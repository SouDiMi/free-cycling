# Blue Traveler / mobile rendering asset

- Approved Blender source: `Traveler-Blue-Garment.blend`, maintained separately from the runtime repository.
- Base mesh and hair: pixiv VRoid beta HairSample_Male, CC0: https://vroid.pixiv.help/hc/en-us/articles/4402614652569-Do-VRoid-Studio-s-sample-models-come-with-conditions-of-use
- Cotton surface roughness/displacement: ambientCG Fabric080, CC0: https://ambientcg.com/view?id=Fabric080 . The sample's plaid color is not used.
- Garment pattern interpretation, tailoring and wind shape keys were made for Free Cycling; no commercial brand/logo asset is packaged.
- Pipeline: restore the source skeleton rest pose, use selected character geometry only, remove unused expression targets, author the three wind shape keys, export GLB, limit textures to 128–384 px, then bundle trimmed GLB and RGBA image data in the zlib-compressed FCAR archive.
- SHA-256: `ceee66d4ee6efdd0a281d62ac92e35a0cb931164f35e25deee0dbb3f8eb7099c`.
