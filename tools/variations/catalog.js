import { defineCatalog } from '@json-render/core';
import { schema } from '@json-render/svelte/schema';
import { z } from 'zod';
const c = (props, kids) => ({ props: z.object(props).strict(), slots: kids ? ['default'] : [], description: 'MCSA part' });
const s = z.string(), o = z.optional;
export const catalog = defineCatalog(schema, { actions: {}, components: {
  Page: c({ title: s, lede: s }, true), Panel: c({ title: o(s) }, true), Text: c({ text: s, strong: o(s), small: o(z.boolean()) }),
  Button: c({ label: s, quiet: o(z.boolean()), waiting: o(z.boolean()) }), Tabs: c({ items: z.array(s) }), Row: c({ title: s, detail: s, status: s, late: o(z.boolean()) }),
  Choices: c({ legend: s, options: z.array(s), many: o(z.boolean()), picked: o(z.number()) }), Field: c({ label: s, long: o(z.boolean()) }),
  Steps: c({ items: z.array(s), done: z.number() }), Quote: c({ text: s })
} });
