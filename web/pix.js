const pixKey='soudevsouza@gmail.com',pixName='DEVSOUZA',pixCity='BALSAS';
let activePix='',pixCents=500;
function field(n,value){
 if(value.length>99)throw Error();
 return n+String(value.length).padStart(2,'0')+value;
}
function pixId(cents){
 if(!Number.isSafeInteger(cents)||cents<500||cents>999999999999)throw Error('Valor inválido');
 let amount=Math.floor(cents/100)+'.'+String(cents%100).padStart(2,'0');
 let code=field('00','01')+field('26',field('00','br.gov.bcb.pix')+field('01',pixKey))+
 field('52','0000')+field('53','986')+field('54',amount)+field('58','BR')+field('59',pixName)+
 field('60',pixCity)+field('62',field('05','***'))+'6304';
 let crc=0xffff;
 for(let i=0;i<code.length;i++){
  crc^=code.charCodeAt(i)<<8;
  for(let b=0;b<8;b++)crc=((crc<<1)^((crc&0x8000)?0x1021:0))&0xffff;
 }
 return code+crc.toString(16).toUpperCase().padStart(4,'0');
}
function amountFrom(s){
 const match=s.trim().match(/^(\d{1,10})(?:[.,](\d{1,2}))?$/);
 return match?Number(match[1])*100+Number((match[2]||'').padEnd(2,'0')):0;
}
