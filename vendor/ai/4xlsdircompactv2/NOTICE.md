# 4xLSDIRCompactv2 (ONNX)

The AI Image Upscaler uses the `4xLSDIRCompactv2` super-resolution model
locally in the browser. No image data is uploaded.

## Provenance

- Model: `4xLSDIRCompactv2`
- Author: Philip Hofmann (`Phips`)
- Architecture: SRVGGNetCompact, 64 feature channels, 16 convolutional
  blocks, native 4× scale
- Original weights (fp16 safetensors):
  https://huggingface.co/Phips/4xLSDIRCompact2
- Original weights SHA-256:
  `04cf04f12f7cf7e8cf00b6ede4b981a1bffe52c7c970783945017d0f5bd81de8`
- Author release notes:
  https://github.com/Phhofm/models/releases/tag/4xLSDIRCompact2
- ONNX export:
  https://huggingface.co/huggingworld/onnx-image-models/blob/main/4xLSDIRCompactv2.onnx
- Vendored ONNX SHA-256:
  `f9f36ab2191279a6b15bf26cf8e41c88edf5d4c2d01692d3040f4dc82d1a6823`

The ONNX weights were checked against the published fp16 safetensors. All 53
tensors match within fp16 rounding; the worst per-tensor cosine similarity is
0.9999994, so the browser model is the author's `4xLSDIRCompactv2` weights in a
different container. The published ONNX graph also contains a 4× residual skip of the
input, which is part of that export. No weights were retrained, fine-tuned or
quantised.

## Input and output

- Input: `float32` tensor `[1, 3, height, width]`, RGB in `[0, 1]`
- Output: `float32` tensor `[1, 3, 4 * height, 4 * width]`, clipped to `[0, 1]`
- The model is fully convolutional, so the tool tiles large images and blends
  overlapping tiles instead of resizing the input.

## Licence and attribution

The model weights are licensed under the **Creative Commons Attribution 4.0
International** licence (CC BY 4.0). The full legal code is in `LICENSE` in
this directory.

Attribution: **4xLSDIRCompactv2 by Philip Hofmann, licensed under CC BY 4.0.**
Source: https://huggingface.co/Phips/4xLSDIRCompact2

Changes: the PyTorch weights were converted to an ONNX fp32 graph so they can
run with ONNX Runtime Web. The conversion changes the file format only; the
weights are not modified beyond the precision of the published fp16 source.

CC BY 4.0 permits commercial use, redistribution and modification provided
that attribution is given, a link to the licence is included, and any changes
are indicated. Those conditions are met by this notice and the `LICENSE` file.
