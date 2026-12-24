n=$1; nm=$2; cd /tmp/q
s="scale=786:1704:force_original_aspect_ratio=increase,crop=786:1704,fps=24,setsar=1,format=yuv420p"
d=$(python3 -c "import os;print(len(os.listdir('/tmp/q/w$n'))/24+0.4)")
ffmpeg -v error -y -framerate 24 -i w$n/%04d.jpg -i sel/$n-$nm.mp4 -threads 1 -filter_complex "[0]$s,tpad=stop_mode=clone:stop_duration=0.8,settb=1/24[a];[1]$s,settb=1/24[b];[a][b]xfade=transition=slideleft:duration=0.4:offset=$d" -c:v libx264 -crf 22 -preset fast -pix_fmt yuv420p -movflags +faststart $n-$nm.mp4
