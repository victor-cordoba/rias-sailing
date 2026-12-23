"""Reopen the generated archives using OpenUSD and check the ZIP layout."""
from pathlib import Path
import struct
import sys
from zipfile import ZIP_STORED, ZipFile

from pxr import Usd, UsdGeom, UsdUtils, UsdValidation

registry = UsdValidation.ValidationRegistry()
checks = registry.GetAllValidatorMetadata()
context = UsdValidation.ValidationContext(metadata=checks)
print('Validadores OpenUSD', len(checks))
if not sys.argv[1:]:
    raise SystemExit('Indica uno o varios archivos USDZ')

for file in sys.argv[1:]:
    path = Path(file).resolve()
    with ZipFile(path) as z, path.open('rb') as f:
        assert z.testzip() is None
        for panel in ['Mayor']+(['Foque'] if 'Foque.png' in z.namelist() else []):
            for suffix in ['','-normal','-rough']:
                assert panel+suffix+'.png' in z.namelist()
        assert z.infolist()[0].filename.endswith('.usdc')
        for entry in z.infolist():
            assert entry.compress_type==ZIP_STORED
            f.seek(entry.header_offset+26)
            name, extra = struct.unpack('<HH', f.read(4))
            assert (f.tell()+name+extra)%64==0, entry.filename
    stage = Usd.Stage.Open(str(path))
    assert UsdGeom.GetStageMetersPerUnit(stage)==1
    assert UsdGeom.GetStageUpAxis(stage)==UsdGeom.Tokens.y
    assert not UsdUtils.ComputeAllDependencies(str(path))[2]
    assert stage.GetDefaultPrim()
    results = context.Validate(stage)
    assert not results, [x.GetErrorAsString() for x in results]
    print(path.name, len(z.infolist()), 'ficheros, verificado')
