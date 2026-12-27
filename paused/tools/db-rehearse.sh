# forward rehearsal on a filled copy: every old table keeps every row and every old column's value. args: dir with the new migrations, source db
S=/tmp/claude-0/s/632613733662/scratchpad; cd $S/$1; source $S/count-env.sh; O=$PG_URL_OWNER; A="${O/%mcsa_count/postgres}"; N=mcsa_rehearse_test; U="${O/%mcsa_count/$N}"
psql "$A" -qc "DROP DATABASE IF EXISTS $N" -c "CREATE DATABASE $N TEMPLATE $2 OWNER mcsa_owner" 2>&1 | grep -v NOTICE
[ -f $S/reh-cols.txt ] && mv $S/reh-cols.txt $S/reh-cols.old
psql "$U" -AtF' ' -c "SELECT format('%I.%I', table_schema, table_name), string_agg(quote_ident(column_name), ',' ORDER BY ordinal_position) FROM information_schema.columns JOIN information_schema.tables USING (table_schema, table_name) WHERE table_type = 'BASE TABLE' AND table_schema NOT IN ('pg_catalog','information_schema','public') GROUP BY 1 ORDER BY 1" > $S/reh-cols.txt
sums() { while read -r t c; do echo "SELECT '$t', count(*), md5(coalesce(string_agg(md5(row($c)::text), '' ORDER BY md5(row($c)::text)), '')) FROM $t;"; done < $S/reh-cols.txt | psql "$U" -At; }
sums > $S/reh-before.txt; s=$(date +%s%3N); PG_URL_OWNER=$U npm run migrate 2>&1 | grep -E "^ok|FAIL|complete"; echo "took $(( $(date +%s%3N) - s )) ms"; sums > $S/reh-after.txt
echo "tables: $(wc -l < $S/reh-before.txt), rows: $(awk -F'|' '{s+=$2} END{print s}' $S/reh-before.txt), changed:"; diff $S/reh-before.txt $S/reh-after.txt && echo none
psql "$U" -Atc "SELECT 'not validated: '||conrelid::regclass||' '||conname FROM pg_constraint WHERE NOT convalidated"
