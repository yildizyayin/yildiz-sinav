import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, copyFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
const version='0.10.14';
const target=resolve(process.env.XR_ASSET_DIR || 'public/kesif-lab/vendor/hand-tracking');
const expected={
 'vision_bundle.mjs':'e77f281f9619150d937023c355bae170e9120e3b9e43f1e23a2a7bee07197669',
 'wasm/vision_wasm_internal.js':'9440cf0cc0cea21800e31581ec32aeedcc5fbf9df4509796bbc7d3f99e52ab9c',
 'wasm/vision_wasm_internal.wasm':'f82a8e6c05e08a44cc9f9e7ec5f845935bcbb1b1500ebe8c2f4812fb4e2917dc',
 'wasm/vision_wasm_nosimd_internal.js':'abe9b6fbeaf86fcb53a5edce3926c82ccb0619e18fed4d9d9ce561ee7f55e054',
 'wasm/vision_wasm_nosimd_internal.wasm':'38b61feab2fd7934e05cbe9f68baa308978a5e3b7f85c1913bb8ae89b8ef8b97',
 'hand_landmarker.task':'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1',
};
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const valid=(root)=>Object.entries(expected).every(([file,digest])=>existsSync(join(root,file))&&hash(join(root,file))===digest);
if(valid(target)){console.log('XR camera assets already verified.');process.exit(0)}
const tmp=mkdtempSync(join(tmpdir(),'anunex-xr-'));
try{
 const npm=process.env.npm_execpath;
 const args=['pack','@mediapipe/tasks-vision@'+version,'--ignore-scripts','--fetch-retries=1','--fetch-timeout=30000','--pack-destination',tmp,'--silent'];
 if(npm)execFileSync(process.execPath,[npm,...args],{stdio:'inherit',timeout:90000});
 else execFileSync(process.platform==='win32'?'npm.cmd':'npm',args,{stdio:'inherit',timeout:90000});
 execFileSync('tar',['-xzf',join(tmp,'mediapipe-tasks-vision-'+version+'.tgz'),'-C',tmp],{timeout:30000});
 const pack=join(tmp,'package'),model=join(pack,'hand_landmarker.task');
 if(process.env.XR_MODEL_FILE)copyFileSync(resolve(process.env.XR_MODEL_FILE),model);
 else execFileSync('curl',['--fail','--location','--max-time','75','--output',model,'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'],{stdio:'inherit',timeout:85000});
 if(!valid(pack))throw new Error('MediaPipe asset hash mismatch; refusing to copy.');
 for(const file of Object.keys(expected)){const to=join(target,file);mkdirSync(dirname(to),{recursive:true});copyFileSync(join(pack,file),to);}
 for(const filename of ['README.md','package.json','LICENSE','NOTICE'])if(existsSync(join(pack,filename)))copyFileSync(join(pack,filename),join(target,filename));
 writeFileSync(join(target,'checksums.json'),JSON.stringify(expected,null,2)+'\n');
 console.log('XR camera assets prepared and verified.');
}catch(error){console.error('XR camera assets not prepared:',error.message);if(!process.argv.includes('--optional'))process.exitCode=1;}
finally{rmSync(tmp,{recursive:true,force:true});}
