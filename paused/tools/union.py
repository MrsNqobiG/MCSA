import re
p='BUILD_LEDGER.md';s=open(p).read()
s=re.sub(r"<<<<<<< [^\n]*\n(.*?)\n?=======\n(.*?)>>>>>>> [^\n]*\n",lambda m:m.group(1).rstrip('\n')+'\n\n'+m.group(2),s,flags=re.S)
assert '<<<<<<<' not in s; open(p,'w').write(s)
