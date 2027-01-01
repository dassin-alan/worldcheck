import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
const output=await build({entryPoints:['src/view.ts'],bundle:true,write:false,minify:true,legalComments:'inline'})
const page=readFileSync('src/index.html','utf8')
const license=readFileSync('node_modules/three/LICENSE','utf8')
writeFileSync('dist/index.html',page.replace('/*BUNDLE*/',()=> '/*'+license+'*/\n'+output.outputFiles[0].text))
