# monta3.py CARPETA_DE_TOMAS SALIDA.mp4 [ancho alto]: une las tomas de montaje3.json, pone la canción entera y el rótulo final.
import json,sys,subprocess,os
src,out=sys.argv[1],sys.argv[2];W,H=(sys.argv[3:5]+['1920','1080'])[:2]
here=os.path.dirname(os.path.abspath(__file__))
m=json.load(open(here+'/montaje3.json'));edit=m['tomas'];FPS=30
total=edit[-1][1]+edit[-1][2]
with open(here+'/lista3.txt','w') as f:
    for name,a,n,old in edit:
        for i in range(n):
            p=f'{src}/{name}/{i:04d}.jpg'
            assert os.path.exists(p),p
            f.write(f"file '{p}'\nduration {1/FPS}\n")
T=total/FPS;tt=m['titulo']/FPS
fc=(f"[0:v]scale={W}:{H},eq=saturation=1.1:contrast=1.03,vignette=PI/7,noise=alls=5:allf=t,fade=t=in:st=0:d=0.6[v];"
    f"[1:v]scale={W}:{H},format=rgba[t];[v][t]overlay=enable='gte(t,{tt})',fade=t=out:st={T-1}:d=1,format=yuv420p[o];"
    f"[2:a]apad,atrim=0:{T},afade=t=out:st={T-2.5}:d=2.5[a]")
subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-r',str(FPS),'-i',here+'/lista3.txt','-loop','1','-framerate',str(FPS),'-i',here+'/titulo.png','-i',here+'/musica3.wav',
 '-filter_complex',fc,'-map','[o]','-map','[a]','-t',str(T),'-r',str(FPS),'-c:v','libx264','-preset','medium','-crf','21','-c:a','aac','-b:a','192k','-movflags','+faststart',out],check=True)
print(out,T)
