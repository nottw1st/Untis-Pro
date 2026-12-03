const fs=require('fs');const path=require('path');
const target=path.resolve('public/ocr');fs.mkdirSync(target,{recursive:true});
for(const name of ['tesseract-core-lstm.wasm.js','tesseract-core-simd-lstm.wasm.js','tesseract-core-relaxedsimd-lstm.wasm.js']) fs.copyFileSync(path.join('node_modules/tesseract.js-core',name),path.join(target,name));
fs.copyFileSync('node_modules/tesseract.js/dist/worker.min.js',path.join(target,'worker.min.js'));
fs.copyFileSync('node_modules/@tesseract.js-data/deu/4.0.0_best_int/deu.traineddata.gz',path.join(target,'deu.traineddata.gz'));
