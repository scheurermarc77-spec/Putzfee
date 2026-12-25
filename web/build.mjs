import {build} from 'esbuild'
await build({entryPoints:['web/main.tsx'],bundle:true,minify:true,jsx:'automatic',target:'es2020',outfile:'docs/plan.js',legalComments:'eof'})
