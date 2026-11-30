import zipfile,sys
src,html,dst=sys.argv[1:4]
dex=sys.argv[4] if len(sys.argv)>4 else None
zin=zipfile.ZipFile(src); zout=zipfile.ZipFile(dst,'w')
for zi in zin.infolist():
    if zi.filename.startswith('META-INF/'): continue
    data=open(html,'rb').read() if zi.filename=='assets/index.html' else open(dex,'rb').read() if (dex and zi.filename=='classes.dex') else zin.read(zi)
    n=zipfile.ZipInfo(zi.filename,date_time=(1980,1,1,0,0,0)); n.compress_type=zi.compress_type; n.external_attr=zi.external_attr
    if n.compress_type==zipfile.ZIP_STORED:
        off=zout.fp.tell()+30+len(n.filename.encode())
        n.extra=b'\0'*((4-off%4)%4)
    zout.writestr(n,data)
zout.close()
z=zipfile.ZipFile(dst)
for i in z.infolist():
    if i.compress_type==0: print(i.filename,'data offset %4 =',(i.header_offset+30+len(i.filename)+len(i.extra))%4)
