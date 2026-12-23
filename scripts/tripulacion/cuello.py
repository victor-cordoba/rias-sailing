"""What the crop of a generated head leaves below the hair of the nape."""
def scraps(c,tone,marks,made):
    """Faces, by centre and colour, that are torn bits of neck: the body has its own."""
    skin=(tone[:,0]-tone[:,2]>.10)&(tone.mean(1)>.22)
    if not made.get('placas'):return skin&(c[:,1]>marks[234][1]+.030)&(c[:,2]<marks[234][2]-.02)&bool(made.get('nuca'))
    return (c[:,1]>marks[152][1]+.0925)&(c[:,2]<marks[152][2]+.074)&(tone[:,0]-tone[:,2]>.10)&(tone.mean(1)>.22)
