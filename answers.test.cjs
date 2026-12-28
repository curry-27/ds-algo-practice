const {test}=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),window={};
for(const file of ['questions.js','questions_v2.js'])vm.runInNewContext(fs.readFileSync(file,'utf8'),{window});
const nums=s=>s.match(/\d+/g).map(Number);
function possible(sequence){
  const stack=[];let n=1;
  for(const v of nums(sequence)){
    while(n<=v)stack.push(n++);
    if(stack.pop()!==v)return false;
  }
  return true;
}
function post(pre,mid){
  if(!pre.length)return [];
  const n=mid.indexOf(pre[0]);
  return [...post(pre.slice(1,n+1),mid.slice(0,n)),...post(pre.slice(n+1),mid.slice(n+1)),pre[0]];
}
function solve(type,q){
  const s=q.stem,arr=()=>nums(s.match(/\[[\d, ]+\]/)[0]);
  switch(type){
    case 'pop': { const bad=q.options.filter(t=>!possible(t));assert.equal(bad.length,1);return bad[0]; }
    case 'cq': {const [n,f,r]=nums(s);return (r+n-f)%n;}
    case 'tree':return Math.ceil(nums(s)[0]/2);
    case 'huff': {const a=nums(s);let v=0;while(a.length>1){a.sort((x,y)=>y-x);const w=a.pop()+a.pop();v+=w;a.push(w);}return v;}
    case 'trd': {const [pre,mid]=s.match(/[A-Z](?: [A-Z])+/g);return post(pre.split(' '),mid.split(' ')).join(' ');}
    case 'pfe': {const [a,b,c,d]=nums(s);return (a+b)*(c-d);}
    case 'sym': {const [x,y]=nums(s).slice(-2).sort((a,b)=>a-b);return y*(y-1)/2+x-1;}
    case 'bs': {const t=nums(s).at(-1),a=arr();let n=0,l=0,h=a.length-1;while(l<=h){const i=(l+h)>>1;n++;if(a[i]===t)break;if(a[i]>t)h=i-1;else l=i+1;}return n+' 次';}
    case 'kmp': {
      const pat=s.split(String.fromCharCode(96))[1];
      return Array.from(pat,(_,i)=>{
        if(!i)return 0;
        const prefix=pat.slice(0,i);
        for(let k=i-1;k>0;k--)if(prefix.endsWith(prefix.slice(0,k)))return k+1;
        return 1;
      }).join(' ');
    }
    case 'sh':case 'heap':case 'qs':{
      const a=arr(),swap=(i,j)=>{[a[i],a[j]]=[a[j],a[i]];};
      if(type==='sh')for(let i=3;i<a.length;i++){if(a[i]<a[i-3])swap(i,i-3);}
      if(type==='heap'){
        function sink(i){let j=i*2+1;if(a[j+1]>a[j])j++;if(a[j]>a[i]){swap(i,j);sink(j);}}
        for(let i=(a.length>>1)-1;i>=0;i--)sink(i);
      }
      if(type==='qs'){
        let l=0,r=a.length-1;
        while(l<r){while(l<r&&a[r]>=a[l])r--;swap(l,r);while(l<r&&a[l]<=a[r])l++;swap(l,r);}
      }
      return '['+a.join(', ')+']';
    }
    default:throw Error(type);
  }
}
test('从题干独立求解 12 种动态题，栈题逐项模拟验证唯一解',()=>{
  const seen=new Set();
  for(let i=0;i<3000;i++){
    const q=window.DS_QUESTIONS.generateDynamicQuestion('all'),type=q.id.split('-')[1];
    seen.add(type);
    assert.equal(String(q.options[q.answer]),String(solve(type,q)),q.stem);
  }
  assert.equal(seen.size,12);
});
