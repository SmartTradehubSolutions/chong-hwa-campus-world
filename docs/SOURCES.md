# School references and media provenance

School assets are credited here for traceability. These citations do not grant a reuse license; see [ASSET_RIGHTS.md](../ASSET_RIGHTS.md).

## School and campus photography

- [Official school website](https://www.chonghwakl.edu.my/).
- [Campus facilities directory](https://www.chonghwakl.edu.my/campusfacilities/): building names, facility descriptions and linked panoramas.
- [Media manifest](media-manifest.json): individual panorama source pages, original download URLs and filenames under `public/media/`.
- [Official campus map](https://www.chonghwakl.edu.my/wp-content/uploads/2026/05/20251224-CampusMap-Pg1.jpg): stored as `public/media/campus-map.jpg`.
- [Sports centre opening article](https://www.chonghwakl.edu.my/2025/02/28/20250228-liankehuodongzhongxinqiyongli-news/): architectural references for the arena. The local `public/media/arena-photo.jpg` is a conventional photograph, not a 360° panorama.

The panoramas currently mapped to building visits retain their original school-source resolution; other preview JPEGs have been resized for web delivery. Files in `public/thumbs/` are derived from these photographs; `arena.jpg` derives from the arena photograph. They remain subject to the source material's rights.

## Campus layout

The 3D campus, flat plan and walking minimap share the campus boundary, block footprints, front gates and road derived from [OpenStreetMap contributors](https://www.openstreetmap.org/way/278136477) under the [Open Database License](https://www.openstreetmap.org/copyright). The projected source coordinates are in `lib/campus/campus-footprints.mjs`. The [2026 school plan](https://www.chonghwakl.edu.my/wp-content/uploads/2026/05/20251224-CampusMap.pdf) identifies the blocks, and the [orientation booklet](https://www.chonghwakl.edu.my/wp-content/uploads/2025/12/2026Orientation-Booklet.pdf) identifies the Level 2 basketball court, the outdoor volleyball court and the arena's rooftop track.

The main entrance, Dataran Chong Hwa, courtyard stage and Bian Xing Hu photographs in the facilities directory informed the visible façades and courtyard details. Where sources give limited exterior views, heights, façade details, landscaping and paths are estimated. The four front gates have mapped positions. The school plan also marks two rear gates whose positions are less well documented.

Gate A's street approach was cross-checked against the [school's frontage presentation, page 30](https://www.chonghwakl.edu.my/edufair/wp-content/uploads/2022/06/20220603%E5%AE%B6%E9%95%BF%E4%BA%A4%E6%B5%81%E4%BC%9A.pdf#page=30), a [2025 visitor photograph](https://gh.scnu.edu.cn/person/a/20250710/1062.html), and a [wider street photograph](https://youthcult.org/2021/for-malaysian-students-is-china-a-better-option-6fd01d0e). These views and the panorama show the right-side Gate A plaque, left-side booth, attached balcony, and bilingual brick frontage. The individual dimensions and near-building seam remain estimates. The folding gate is open in Walk so visitors can pass.

The rebuilt Level 2 square follows the [school panorama](https://www.chonghwakl.edu.my/campusfacilities/cfac-dataranchkl/) and joins Chong Hwa Building above the [documented parking level](https://www.chonghwakl.edu.my/chklhistory/chklhist2020todate/). The [solar project aerial](https://www.efsrevision.com/case/chong-hwa-independent-high-school/) shows the hall roof and the covered path at the pond end of the square. The Hall doorway position, parking-bay details and exact stair dimensions are reconstructed from the available views and plans.

## Authentic branding

- `public/branding/chkl-official-crest.png`: [school site icon](https://www.chonghwakl.edu.my/wp-content/uploads/2020/08/chklheaderlogoicon.png), 120 × 120 pixels.
- `public/branding/chkl-official-header.png`: [school bilingual header](https://www.chonghwakl.edu.my/wp-content/uploads/2020/08/chklheaderlogo.png), 753 × 166 pixels.

These supplied PNGs retain their original colors and proportions. The crest is used on the interface and selected scene elements; its presence in the model does not imply that every placement is documented on the physical campus.

## Uniform and building references

- [Official 2024 bookstore guide](https://www.chonghwakl.edu.my/wp-content/uploads/2024/10/2024-BookStoreGuide20241002.pdf).
- [Official illustrated uniform price list](https://www.chonghwakl.edu.my/dev/wp-content/uploads/2017/05/%E6%A0%A1%E6%9C%8D%E4%BB%B7%E7%9B%AE%E8%A1%A8%E9%99%84%E5%9B%BE.pdf).
- [Dataran panorama](https://www.chonghwakl.edu.my/wp-content/uploads/2023/07/campus360-DataranCHKL.jpg): courtyard materials, basketball colors and adjoining façades.
- [Main entrance panorama](https://www.chonghwakl.edu.my/wp-content/uploads/2023/07/campus360-MainEntrance.jpg): folding gate, brick piers and entrance context.

Student models interpret the referenced white shirts and shorts for boys and blue pinafores over white blouses for girls, with white socks and shoes. The characters are fictional and simplified. Teacher clothing is illustrative; it is not claimed to be an official teacher uniform.

The model combines references from different dates, including 2020/2023 panoramas and the more recent campus map. The globe rearranges buildings for exploration. Use the school's current plan for official wayfinding.

## Experience inspiration

[CLHS](https://clhs.manfye.com/) inspired the idea of unfolding a campus experience into a map. [Jalan KL](https://jalankl.themasterofnone.xyz/) inspired walkable exploration. This is an acknowledgment of the references, not a claim of shared authorship, affiliation or endorsement.

## Material realism update · 10 September 2026

The reconstructed scene uses locally hosted albedo, OpenGL normal and roughness maps from [Poly Haven](https://polyhaven.com/). Seven CC0 material sets are documented in [texture-manifest.json](texture-manifest.json). Metric texture coordinates keep brick and paving size consistent across large façades. These generic surface scans approximate the referenced concrete, brick and roof finishes; they do not establish exact school materials.

## Building visits · 12 September 2026

Entrance interactions open the original school panoramas directly. The image picker exposes other mapped photographic viewpoints in the same building. These are fixed-camera photographs; indoor walking and photo-depth models have been removed.

Blocks I, J, G, E, C and L have no verified panorama assigned. Those visits show building information, with an ordinary official photograph available for the sports arena (L). Original image URLs and source pages remain recorded in the [media manifest](media-manifest.json).

The general hostel room photograph is retained in the media archive but is not assigned specifically to the girls’ building: the source describes both hostels and does not identify which one is pictured. The girls’ hostel visit keeps the mapped ground-floor canteen viewpoint.

## Trees · 12 September 2026

Tree trunks and branches use the existing bark material; individual curved leaves are generated in code with varied shapes, placement and colors. These trees are illustrative vegetation, not surveyed species or exact planting locations.
