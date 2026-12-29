<?php
// Parte del día para la opción «Tiempo real» del juego.
//
// Lo lanza el cron del alojamiento, fuera de la carpeta pública. Pide a MeteoSIX
// (MeteoGalicia) la previsión de un punto de la ría y la marea de Vigo como
// mucho una vez al día, guarda el resumen junto a este archivo y deja una copia
// en la web, que es lo único que lee el navegador.
//
// La clave es personal: vive en `meteosix.env`, al lado de este archivo, con
// permisos 600, y nunca sale en la salida, en el resumen ni en el repositorio.
//
//   php tiempo-real.php <carpeta pública>

const POINT = '-8.80,42.23';
const API = 'https://servizos.meteogalicia.gal/apiv5/';
const VARIABLES = 'wind,sky_state,temperature,precipitation_amount,significative_wave_height,relative_peak_period,sea_water_temperature';
const WAKE_HOUR = 6;      // los modelos salen a primera hora
const RETRY = 55 * 60;    // tras un fallo, no se insiste antes

function fail(string $why) {
    fwrite(STDERR, $why . "\n");
    exit(1);
}

function secret(): string {
    $file = __DIR__ . '/meteosix.env';
    if (!is_readable($file)) fail('Falta meteosix.env');
    foreach (file($file, FILE_IGNORE_NEW_LINES) as $line) {
        if (preg_match('/^METEOSIX_API_KEY=(\S+)$/', trim($line), $found)) return $found[1];
    }
    fail('meteosix.env no trae METEOSIX_API_KEY');
}

function ask(string $operation, string $query, string $key): array {
    $curl = curl_init(API . $operation . '?' . $query . '&format=application/json&API_KEY=' . rawurlencode($key));
    curl_setopt_array($curl, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 60, CURLOPT_FOLLOWLOCATION => false]);
    $body = curl_exec($curl);
    $status = curl_getinfo($curl, CURLINFO_HTTP_CODE);
    // El error de curl lleva la dirección, y con ella la clave: solo el código.
    if ($body === false || $status !== 200) fail("MeteoSIX no contesta a $operation (HTTP $status)");
    $data = json_decode($body, true);
    $days = $data['features'][0]['properties']['days'] ?? null;
    if (!is_array($days)) fail("Respuesta inesperada de $operation");
    return $days;
}

function seconds(string $instant): int {
    // «2026-12-29T01:00:00+01»: el huso llega sin minutos.
    $date = DateTimeImmutable::createFromFormat('Y-m-d\TH:i:sP', preg_replace('/([+-]\d\d)$/', '$1:00', $instant));
    if (!$date) fail('Fecha ilegible en la respuesta');
    return $date->getTimestamp();
}

function report(string $key): array {
    $hours = [];
    $run = '';
    foreach (ask('getNumericForecastInfo', 'coords=' . POINT . '&variables=' . VARIABLES . '&lang=es', $key) as $day) {
        foreach ($day['variables'] ?? [] as $variable) {
            $name = $variable['name'] ?? '';
            foreach ($variable['values'] ?? [] as $value) {
                $at = seconds($value['timeInstant']);
                if ($name === 'wind') {
                    $hours[$at]['wind'] = $value['moduleValue'] ?? null;
                    $hours[$at]['from'] = $value['directionValue'] ?? null;
                    $run = max($run, (string)($value['modelRun'] ?? ''));
                } else $hours[$at][$name] = $value['value'] ?? null;
            }
        }
    }
    ksort($hours);
    $rows = [];
    $number = fn($v, int $digits) => is_numeric($v) ? round((float)$v, $digits) : null;
    foreach ($hours as $at => $h) {
        // Sin viento no hay hora que ofrecer.
        if (!is_numeric($h['wind'] ?? null) || !is_numeric($h['from'] ?? null)) continue;
        $sky = $h['sky_state'] ?? null;
        $rows[] = [$at, $number($h['wind'], 1), (int)round(fmod($h['from'] + 360, 360)),
            is_string($sky) && preg_match('/^[A-Z_]{1,40}$/', $sky) ? $sky : null,
            $number($h['temperature'] ?? null, 0), $number($h['precipitation_amount'] ?? null, 1),
            $number($h['significative_wave_height'] ?? null, 2), $number($h['relative_peak_period'] ?? null, 0),
            $number($h['sea_water_temperature'] ?? null, 0)];
    }
    if (count($rows) < 12) fail('La previsión llegó casi vacía');

    $tide = [];
    foreach (ask('getTidesInfo', 'coords=' . POINT . '&lang=es', $key) as $day) {
        foreach ($day['variables'] ?? [] as $variable) {
            if (($variable['name'] ?? '') !== 'tides') continue;
            foreach ($variable['values'] ?? [] as $value) {
                if (is_numeric($value['height'] ?? null)) $tide[] = [seconds($value['timeInstant']), round((float)$value['height'], 2)];
            }
        }
    }
    usort($tide, fn($a, $b) => $a[0] <=> $b[0]);
    return [
        'version' => 1,
        'made' => time(),
        'run' => $run,
        'source' => 'MeteoGalicia · MeteoSIX',
        'point' => array_map('floatval', explode(',', POINT)),
        // Hora (s desde 1970), viento km/h, de dónde viene (°), cielo, aire °C,
        // lluvia l/m², ola m, periodo s, agua °C.
        'hours' => $rows,
        // Hora y altura en metros en el puerto de Vigo.
        'tide' => $tide,
    ];
}

$public = rtrim($argv[1] ?? '', '/');
if ($public === '' || !is_dir($public)) fail('Uso: php tiempo-real.php <carpeta pública>');
$cache = __DIR__ . '/tiempo-real.json';
$attempt = __DIR__ . '/ultimo-intento';
$madrid = new DateTimeZone('Europe/Madrid');
$now = new DateTimeImmutable('now', $madrid);
$made = is_file($cache) ? (json_decode(file_get_contents($cache), true)['made'] ?? 0) : 0;
$today = $made && (new DateTimeImmutable('@' . $made))->setTimezone($madrid)->format('Y-m-d') === $now->format('Y-m-d');
$due = !$made || (!$today && (int)$now->format('G') >= WAKE_HOUR);
if ($due && (!is_file($attempt) || time() - filemtime($attempt) >= RETRY)) {
    touch($attempt);
    $json = json_encode(report(secret()), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    file_put_contents($cache . '.tmp', $json);
    rename($cache . '.tmp', $cache);
    echo "Parte nuevo\n";
}
// Cada publicación de la web vacía la carpeta pública: se repone la copia.
$copy = $public . '/tiempo-real.json';
if (is_file($cache) && (!is_file($copy) || md5_file($copy) !== md5_file($cache))) {
    copy($cache, $copy . '.tmp');
    rename($copy . '.tmp', $copy);
    echo "Copia puesta en la web\n";
}
