---
title: 'Rotation Sensitivity in Feed-Forward 3D Reconstruction: A Diagnostic and Training-Free Mitigation with Commodity IMU'
authors:
  - Parastoo Falakaflaki
  - Alisher Abdolkhaev
  - Ozgur Yilmaz
venue: 'BMVC 2026 (under review)'
date: 2026-05-29
---

Feed-forward 3D reconstruction models predict scene geometry from RGB
images in a single network evaluation, yet benchmark averages can mask a
strong dependence on camera motion type. We study this on MapAnything
[4], a recent state-of-the-art feed-forward model that additionally
exposes a pose-conditioning input at inference time — a property shared
by only a small number of feed-forward 3D models. On 61 ETH3D SLAM
scenes [10], MapAnything's rotational pose error grows 12× between
gentle (< 2° per window) and aggressive (> 20° per window, 0.67% of the
benchmark) camera motion, consistent with a loss of visual overlap
between frames as inter-frame rotation increases. Supplying only
ground-truth rotation through this interface closes 75% of the gap in
RPErot and 38% of the gap in METRICAR (depth accuracy) between
image-only inference and full ground-truth pose conditioning. A
commodity IMU gyroscope, integrated over the short window between input
frames without filtering or bias correction, matches ground-truth
rotation to within 0.02° RPErot and closes a comparable 73% of the gap.
Accelerometer-derived translation is drift-corrupted and worsens ATE on
35 of 61 scenes, making rotation-only conditioning the default
configuration. Probing these results cross-model on OmniVGGT [8], a
recent VGGT-based feed-forward model with its own pose-conditioning
interface, we find that the rotation-error reduction transfers but the
absolute-trajectory improvement does not, indicating that the ATE
benefit is specific to MapAnything. IMU rotation thus offers a
practical, training-free mitigation for the rotational component of
this motion-sensitivity failure mode in feed-forward 3D models that
expose a pose-conditioning input, with additional trajectory-level
gains observed on MapAnything.
