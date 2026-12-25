# monta4.py SALIDA.mp4 [ancho alto]: une las tomas de montaje4.json (carpetas v2/, v3/ y f4/ de JPG), pone la canción entera,
# el sonido del juego por debajo (juego4.wav, de sonido4.mjs) y el rótulo final.
import json,sys,subprocess,os
out=sys.argv[1];W,H=(sys.argv[2:4]+['1920','1080'])[:2]
here=os.path.dirname(os.path.abspath(__file__))
m=json.load(open(here+'/montaje4.json'));edit=m['tomas'];FPS=30
total=edit[-1][1]+edit[-1][2]
with open(here+'/lista4.txt','w') as f:
    for name,a,n,src,off in edit:
        for i in range(n):
            p=f"{here}/{'f4' if src=='v4' else src}/{name}/{off+i:04d}.jpg"
            assert os.path.exists(p),p
            f.write(f"file '{p}'\nduration {1/FPS}\n")
T=total/FPS;tt=m['titulo']/FPS;M=m.get('musica',0)
# La ría suena fuerte hasta que entra la canción y entonces baja casi al mínimo; en las tomas de tormenta sube un poco para que se oiga el trueno.
ALTO,BAJO,TRUENO=2.4,0.15,0.45
vol=f"if(lt(t,{M}),{ALTO},if(lt(t,{M+1.2}),{ALTO}+({BAJO}-{ALTO})*(t-{M})/1.2,{BAJO}))"+''.join(f"+{TRUENO-BAJO}*between(t,{a/FPS},{(a+n)/FPS})" for name,a,n,src,off in edit if 'tormenta' in name)
fc=(f"[0:v]scale={W}:{H},eq=saturation=1.1:contrast=1.03,vignette=PI/7,noise=alls=5:allf=t,fade=t=in:st=0:d=0.6[v];"
    f"[1:v]scale={W}:{H},format=rgba[t];[v][t]overlay=enable='gte(t,{tt})',fade=t=out:st={T-1}:d=1,format=yuv420p[o];"
    f"[2:a]aresample=48000,adelay={int(M*1000)}:all=1,apad,atrim=0:{T}[s];[3:a]aresample=48000,atrim=start=1.6,asetpts=PTS-STARTPTS,volume='{vol}':eval=frame,apad,atrim=0:{T}[g];"
    f"[s][g]amix=inputs=2:normalize=0,alimiter=limit=0.97,afade=t=out:st={T-2.5}:d=2.5[a]")
subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-r',str(FPS),'-i',here+'/lista4.txt','-loop','1','-framerate',str(FPS),'-i',here+'/titulo.png','-i',here+'/musica3.wav','-i',here+'/juego4.wav',
 '-filter_complex',fc,'-map','[o]','-map','[a]','-t',str(T),'-r',str(FPS),'-c:v','libx264','-preset','medium','-crf',os.environ.get('CRF','21'),'-c:a','aac','-b:a','192k','-movflags','+faststart',out],check=True)
print(out,T)
