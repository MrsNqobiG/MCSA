import subprocess,sys
# ledger lines present in a parent but not in the join
def g(r): return subprocess.run(['git','show',r+':BUILD_LEDGER.md'],capture_output=True,text=True).stdout
j=set(l.strip() for l in g(sys.argv[1]).split('\n'))
for p in sys.argv[2:]:
    m=[l for l in g(p).split('\n') if l.strip() and l.strip() not in j]
    print(p[:9],'lines not in the join:',len(m)); [print('   ',l[:170]) for l in m[:12]]
t=g(sys.argv[1]).split('\n'); h=[l for l in t if l.startswith('## ') or l.startswith('### ')]
print('headings',len(h),'twice:',[x[:90] for x in {y for y in h if h.count(y)>1}][:6])
