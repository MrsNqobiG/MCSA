# dedup.py <parent...>: drop the second, identical copy of an entry that is doubled here but not in any parent
import subprocess,sys,re
def show(r): return subprocess.run(['git','show',r+':BUILD_LEDGER.md'],capture_output=True,text=True).stdout
def heads(t): return [l for l in t.split('\n') if re.match(r'##',l)]
par=[heads(show(r)) for r in sys.argv[1:]]
L=open('BUILD_LEDGER.md').read().split('\n')
idx=[i for i,l in enumerate(L) if re.match(r'##',l)]+[len(L)]
ent=[(L[a],a,b) for a,b in zip(idx,idx[1:])]; drop=set(); seen={}
for h,a,b in ent:
    body=[x for x in L[a:b] if x.strip()]
    if h in seen and max(p.count(h) for p in par)<2:
        o=seen[h]
        if set(body)<=set(o): drop|=set(range(a,b)); print('dropped',h[:70])
        elif set(o)<=set(body): print('EARLIER IS SHORTER',h[:80])
        else: print('DIFFER',h[:80]); [print('   only later:',x[:150]) for x in body if x not in o]; [print('   only earlier:',x[:150]) for x in o if x not in body]
    seen.setdefault(h,body)
open('BUILD_LEDGER.md','w').write('\n'.join(l for i,l in enumerate(L) if i not in drop))
