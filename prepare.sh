set -eu
npm install --ignore-scripts --no-save --package-lock=false playwright@1.51.1 pdfjs-dist@4.10.38 tesseract.js@5.1.1 tesseract.js-core@5.1.1 @tesseract.js-data/por@1.0.0
cp node_modules/pdfjs-dist/build/pdf{,.worker}.min.mjs .
cp node_modules/tesseract.js/dist/{tesseract.min.js,worker.min.js} .
cp node_modules/tesseract.js-core/tesseract-core-lstm.wasm* .
cp "$(find node_modules/@tesseract.js-data/por -name por.traineddata.gz | head -1)" .
for lib in pdfjs-dist tesseract.js tesseract.js-core;do cp node_modules/$lib/LICENSE* "LICENSE-$lib.txt";done
