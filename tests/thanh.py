"""Đo bộ nhận thanh điệu (js/noi.js) trên các âm tiết do người thật đọc: đường cao độ phải ra đúng thanh."""
import collections
from chung import *
with trang(luu=DA_BAT) as t:
    t.goto(t.goc)
    r = t.evaluate("""async()=>{await Loa.tai('am');await Loa.tai('ten');const ra=[];
      for(const k of Object.keys(TIENG).filter(k=>/^s-.*[1-4]$/.test(k))){
        const b=atob(TIENG[k]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
        const [x,sr]=await giaiAm(new Blob([u])),d=duongGiong(doCaoDo(x,sr));
        ra.push([k.slice(2),d?doanThanh(d):0,d?d.filter((_,i)=>i%Math.ceil(d.length/8)==0).map(v=>+v.toFixed(1)):[]]);}
      return ra}""")
    c = collections.Counter((int(k[-1]), g) for k, g, _ in r); dung = sum(v for (a, b), v in c.items() if a == b)
    kh = sum(int(k[-1]) == g or (k[-1] == "3" and g == 4) for k, g, _ in r); print(f"{dung}/{len(r)} đúng hẳn, app chấp nhận {kh}/{len(r)}"); print("hàng = thanh thật, cột = đoán (0 = không nghe ra)")
    for a in range(1, 5): print(a, [c[(a, b)] for b in range(5)])
    for k, g, d in [x for x in r if int(x[0][-1]) != x[1]][:24]: print(k, "->", g, d)
    print("ma:", [x[:2] for x in r if x[0][:-1] == "ma"], t.loi)
