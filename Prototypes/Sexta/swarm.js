// Branch, era, prerequisites, budget, active benefit. Era 5 combines prior branches.
export const arbol = [
  ['Q',1,[],2,'materials'], ['E',1,[],3,'speed'], ['O',2,[],4,'sensor'],
  ['O',2,[2],5,'sensor'], ['E',3,[1,3],6,'efficiency'], ['Q',3,[0,1],4,'materials'],
  ['E',4,[4,5],7,'speed'], ['O',4,[3,4],6,'sensor'], ['Q',5,[5,6],8,'materials'],
  ['E',5,[6,7,8],9,'efficiency']
];
export function propuesta(p,id,recursos) {
  const [rama,era,req,coste,tipo]=arbol[id];
  const [agentes,energia,fondos,cpu]=recursos;
  const precio=coste+fondos;
  const nivel=era+({speed:agentes,efficiency:energia,materials:fondos,sensor:cpu})[tipo];
  const viable=p.abierto && !p.tech.includes(id) && req.every(x=>p.tech.includes(x))
    && p.creditos>=precio && recursos.every(x=>Number.isInteger(x)&&x>=1&&x<=4)
    && recursos.reduce((a,b)=>a+b,0)<=9 && nivel>=(p.bonus[tipo]||0);
  return {rama,era,req,precio,tipo,nivel,viable};
}
export function adoptar(p,id,recursos) {
  const v=propuesta(p,id,recursos);
  if(!v.viable) return false;
  p.creditos-=v.precio;
  p.tech.push(id);
  p.bonus[v.tipo]=v.nivel;
  return true;
}
