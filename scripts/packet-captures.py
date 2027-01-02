"""Создаёт синтетические Ethernet/IPv4-записи для занятий 040–051.
Никаких запросов в сеть: только запись байтов с вымышленными адресами.
Поля соответствуют учебным стендам в dist/packets.js. Запуск из корня."""
import struct, socket
from pathlib import Path
A,B,C,G,D='192.168.10.11','192.168.10.22','192.168.20.33','192.168.10.1','192.168.10.44'
ma,mb,mg,mc,md=(bytes.fromhex(s) for s in ('020000001011','020000001022','020000001001','020000002033','020000001044'))
bc=b'\xff'*6
p=lambda ip:socket.inet_aton(ip)
def csum(x):
    if len(x)%2:x+=b'\0'
    z=sum(struct.unpack('!'+str(len(x)//2)+'H',x))
    while z>>16:z=(z&0xffff)+(z>>16)
    return (~z)&0xffff
def eth(s,d,t,body):
    return (d+s+struct.pack('!H',t)+body).ljust(60,b'\0')
def arp(op,s,sm,d,dm=b'\0'*6):
    body=struct.pack('!HHBBH',1,0x0800,6,4,op)+sm+p(s)+dm+p(d)
    return eth(sm,bc if op==1 else dm,0x0806,body)
def ipv4(s,d,sm,dm,kind=1,reply=False,ttl=64,ident=1):
    if kind==1:
        data=b'LANW laboratory test'
        body=struct.pack('!BBHHH',0 if reply else 8,0,0,1,1)+data
        body=body[:2]+struct.pack('!H',csum(body))+body[4:]
    else:
        data=b'LANW sensor'
        body=struct.pack('!HHHH',5000 if reply else 5001,5001 if reply else 5000,8+len(data),0)+data
    h=struct.pack('!BBHHHBBH4s4s',0x45,0,20+len(body),ident,0,ttl,kind,0,p(s),p(d))
    h=h[:10]+struct.pack('!H',csum(h))+h[12:]
    return eth(sm,dm,0x0800,h+body)
def exchange(dest,mac):
    return [arp(1,A,ma,dest),arp(2,dest,mac,A,ma),ipv4(A,dest,ma,mac),ipv4(dest,A,mac,ma,reply=True)]
def write(name,rows,times=None):
    data=struct.pack('<IHHIIII',0xa1b2c3d4,2,4,0,0,65535,1)
    for i,frame in enumerate(rows):
        us=times[i] if times is not None else i*1000
        data+=struct.pack('<IIII',1700000000+us//1000000,us%1000000,len(frame),len(frame))+frame
    Path('dist',name).write_bytes(data)
write('lab040.pcap',[ipv4(D,A,md,ma),*exchange(B,mb),ipv4(A,D,ma,md,17),ipv4(D,A,md,ma,17,True)])
write('lab041.pcap',[arp(1,D,md,G),arp(1,A,ma,B),arp(2,G,mg,D,md),arp(2,B,mb,A,ma),ipv4(A,B,ma,mb),ipv4(B,A,mb,ma,reply=True)])
write('lab042-cold.pcap',exchange(B,mb))
write('lab042-warm.pcap',exchange(B,mb)[2:])
write('lab043.pcap',[arp(1,A,ma,G),arp(2,G,mg,A,ma),ipv4(A,C,ma,mg)])

# Один Echo Request на двух последовательных Ethernet-участках, корректные контрольные суммы.
mgr=bytes.fromhex('020000002001')
write('lab044-in.pcap',[ipv4(A,C,ma,mg,ttl=64,ident=440)])
write('lab044-out.pcap',[ipv4(A,C,mgr,mc,ttl=63,ident=440)])
# ICMP type 3/code 0 содержит исходный IPv4-заголовок и первые 8 байт данных.
silent='192.168.20.34'
unreachable='192.168.30.77'
request=ipv4(A,unreachable,ma,mg,ident=453)
quoted=request[14:14+28]
body=struct.pack('!BBHI',3,0,0,0)+quoted
body=body[:2]+struct.pack('!H',csum(body))+body[4:]
h=struct.pack('!BBHHHBBH4s4s',0x45,0,20+len(body),454,0,64,1,0,p(G),p(A))
h=h[:10]+struct.pack('!H',csum(h))+h[12:]
error=eth(mg,ma,0x0800,h+body)
write('lab045.pcap',[ipv4(A,B,ma,mb,ident=451),ipv4(B,A,mb,ma,reply=True,ident=452),ipv4(A,silent,ma,mg,ident=455),request,error],[0,12000,2000000,4000000,4010000])

# 046. Три пробы на TTL. Точки наблюдения и номера ICMP как в тренажёре.
def trace_frame(src,dst,ttl,seq,kind,quote=b''):
    payload = (bytes(4)+quote if kind==11 else struct.pack('!HH',46,seq)+b'LANW laboratory test')
    body=struct.pack('!BBH',kind,0,0)+payload
    body=body[:2]+struct.pack('!H',csum(body))+payload
    h=struct.pack('!BBHHHBBH4s4s',0x45,0,20+len(body),460+seq,0,ttl,1,0,p(src),p(dst))
    h=h[:10]+struct.pack('!H',csum(h))+h[12:]
    return eth(ma if src==A else mg,mg if src==A else ma,0x0800,h+body)
rows,times=[],[]
for i,delay in enumerate([2,3,2,None,None,None,8,9,8]):
    ttl=i//3+1
    req=trace_frame(A,C,ttl,i+1,8)
    rows.append(req)
    times.append(i*1100000)
    if delay:
        rows.append(trace_frame(G,A,64,i+1,11,req[14:42]) if ttl==1 else trace_frame(C,A,62,i+1,0))
        times.append(times[-1]+delay*1000)
write('lab046.pcap',rows,times)

# 047. В одном сегменте два прибора отвечают за B.
write('lab047.pcap',[arp(1,A,ma,B),arp(2,B,mb,A,ma),arp(2,B,md,A,ma),arp(1,A,ma,B),arp(2,B,mb,A,ma)])
# 048-051. Один сегмент, абсолютная нумерация байтов TCP.
def segment(port,seq=0,ack=0,flags=16,rev=False,data=b'',udp=False):
    a,b,x,y,s,d=(B,A,mb,ma,443,port) if rev else (A,B,ma,mb,port,443)
    proto=17 if udp else 6
    if udp:
        body=struct.pack('!HHHH',port,5000,8+len(data),0)+data
    else:
        body=struct.pack('!HHIIBBHHH',s,d,seq,ack,80,flags,8192,0,0)+data
    off=6 if udp else 16
    pseudo=p(a)+p(b)+struct.pack('!BBH',0,proto,len(body))
    body=body[:off]+struct.pack('!H',csum(pseudo+body) or 65535)+body[off+2:]
    h=struct.pack('!BBHHHBBH4s4s',69,0,20+len(body),0,16384,64,proto,0,p(a),p(b))
    h=h[:10]+struct.pack('!H',csum(h))+h[12:]
    return eth(x,y,2048,h+body)
def start(port):
    return [segment(port,100,0,2),segment(port,700,101,18,True),segment(port,101,701)]
one,two=start(51001),start(51002)
write('lab048.pcap',[v for pair in zip(one,two) for v in pair])
write('lab049.pcap',[one[0],two[0],one[1],one[2],two[0]],[0,1000,2000,3000,1001000])
chunk=segment(51001,101,701,data=b'A'*100)
write('lab050.pcap',one+[chunk,chunk,segment(51001,701,201,rev=True),segment(51001,201,701,data=b'B'*50),segment(51001,701,251,rev=True)],[0,1000,2000,3000,1003000,1004000,1005000,1006000])
write('lab051.pcap',[segment(52000,data=('sample=%d'%v).encode(),udp=True) for v in (31,33,34)],[0,2000000,3000000])
