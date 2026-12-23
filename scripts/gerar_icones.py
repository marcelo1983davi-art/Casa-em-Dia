import subprocess, pathlib
base=pathlib.Path("icons")
for name,size in [("icon-192.png",192),("icon-512.png",512),("icon-maskable-512.png",512),("apple-touch-icon.png",180)]:
    subprocess.run(["rsvg-convert","-w",str(size),"-h",str(size),str(base/"icon.svg"),"-o",str(base/name)],check=True)
print("icones gerados")
