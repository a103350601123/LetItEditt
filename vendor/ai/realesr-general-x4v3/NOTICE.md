# Real-ESRGAN general x4v3 (ONNX)

The AI Image Upscaler uses the `realesr-general-x4v3` super-resolution model
locally in the browser. No image data is uploaded.

## Provenance

- Architecture: SRVGGNetCompact, 4x general image super-resolution
- Original project: https://github.com/xinntao/Real-ESRGAN
- Original weights: `realesr-general-x4v3.pth` from the official
  Real-ESRGAN v0.2.5.0 release:
  https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesr-general-x4v3.pth
- Original weights SHA-256:
  `8dc7edb9ac80ccdc30c3a5dca6616509367f05fbc184ad95b731f05bece96292`
- ONNX export: https://huggingface.co/CoderViking/realesr-general-x4v3-onnx
  (NCHW, opset 17, fp32, dynamic height and width)
- Vendored ONNX SHA-256:
  `1940a93ee08283a0a7286183186357b1688fe9fa8ede74604b424586aaddf112`

## Input and output

- Input: `float32` tensor `[1, 3, height, width]`, RGB in `[0, 1]`
- Output: `float32` tensor `[1, 3, 4 * height, 4 * width]`
- The model is fully convolutional, so the tool tiles large images and blends
  overlapping tiles instead of resizing the input.

## License

BSD 3-Clause. The original Real-ESRGAN license is reproduced in `LICENSE` in
this directory. The ONNX export is distributed under the same BSD 3-Clause
terms. The model is used unmodified apart from the format conversion needed to
run it with ONNX Runtime Web.
