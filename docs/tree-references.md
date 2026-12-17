# IISc tree atlas and modelling references

Research checked 17 December 2026. [Model comparison and CSA plan](tree-study.png) · [Planting rules](../campuses/iisc/style.json) · [Canopy provenance](../campuses/iisc/canopy.json)

Read this as a record of likely species by place. The grid measures vegetation height and extent. It cannot distinguish a species, count trunks or date a planting. The height image dates to December 2019. A November 2026 vegetation mask suppresses some lost canopy. A new tree planted since 2019 may still be absent. The planting algorithm estimates positions, proportions and seasonal colour.

## Location register

| Place and map key | Evidence and decision | Confidence |
| --- | --- | --- |
| Gulmohar Marg · w378597201 | [IISc Quarks](https://quarks.ug.iisc.ac.in/The_Sound_of_Forest_in_an_Urban_Rising/) places gulmohars between the JRD Tata Library and Main Building. [Connect](https://connect.iisc.ac.in/2025/03/campus-canopies/) documents flowering in April and May. Use a low fork and broad sprays of red above green foliage. | High for the approach. Continuation along the named road is inferred. |
| CSA · r8727294 · north frontage on w37930040 | A local observation suggests ashoka. [Connect](https://connect.iisc.ac.in/2025/03/campus-canopies/) describes Indian mast trees on Ashoka Marg. Its [map](https://connect.iisc.ac.in/wp-content/uploads/2025/03/IISC-TREE-MAP-Ashoka-Updated-1-1012x1024.jpg) distinguishes Ashoka and Mirinji in the associated legend. Our road is labelled Mirinji. Use the narrow form of *Monoon longifolium* only in the 96 m frontage strip between the junctions near x 473 and 569. | Provisional. Verify both sides and the lane west of CSA on foot. Keep the original street name. |
| Tala Marg · w264711476, w1117440301, w1352853126, w1269752738 | [Connect’s illustrated guide, PDF p. 31](https://connect.iisc.ac.in/wp-content/uploads/2025/03/Connect-March-2025.pdf#page=31) identifies *Peltophorum pterocarpum*. Replace the palm interpretation with grey bark and raised yellow clusters. | High at avenue level. |
| Amra Marg · w37973857 | The [same illustrated guide](https://connect.iisc.ac.in/wp-content/uploads/2025/03/Connect-March-2025.pdf#page=31) labels Amra as *Spondias pinnata*. Use hog plum with an open crown. | Single illustrated source. Check leaves and fruit before extending beyond this road. |
| Jubilee Garden · w49320521 | [IISc Journal, p. 2](https://journal.iisc.ac.in/index.php/iisc/article/download/781/806#page=2) identifies *Acacia auriculiformis*. [Quarks](https://quarks.ug.iisc.ac.in/The_Sound_of_Forest_in_an_Urban_Rising/) independently describes the plantation. Use a broad crown within the existing wood polygon. | High for presence. The 68% selection probability is an artistic estimate and the garden contains other species. |
| Mandhara, Silver Oak and Nilagiri | [IISc Journal](https://journal.iisc.ac.in/index.php/iisc/article/download/781/806#page=2) supports Bauhinia, Grevillea and Eucalyptus respectively. The road data spells Nilgiri as Nilagiri. | Genus supported. Retain existing rows and extend the species to adjoining canopy. |
| Mahogany Marg | [Connect guide](https://connect.iisc.ac.in/wp-content/uploads/2025/03/Connect-March-2025.pdf#page=31) identifies *Swietenia mahagoni*. | Retain the mahogany model. |
| Madhura, Mirinji outside CSA | No sufficiently precise identification found. Keep mixed planting. Madhuka and Madhura are separate names in the map. | Open question. |

## Visual sources to reopen

The links point to the original hosts. No third-party pictures or video have been copied into the map.

- [K R Prasad’s Gulmohar Marg photograph](https://connect.iisc.ac.in/wp-content/uploads/2025/03/Gulmohar-marg_KR-Prasad.-1024x725.jpg) for crown overlap and seasonal colour.
- [Ravi Jambhekar’s campus illustration](https://connect.iisc.ac.in/wp-content/uploads/2025/03/IISC-TREE-MAP-Ashoka-Updated-1-1012x1024.jpg) and [tree legend](https://connect.iisc.ac.in/wp-content/uploads/2025/03/Tree-Legends-Horizontal-2-1024x416.jpg) for cross-checking corridors. Use surveyed geometry for distances.
- [Chirantan Pramanik’s Mandhara Marg photograph](https://connect.iisc.ac.in/wp-content/uploads/2025/03/Mandhara-Marg-Chirantan-Pramanik-1024x683.jpg) for the shaded road, roofline, building setbacks and shafts of light.
- [IISc Chemistry Matters](https://connect.iisc.ac.in/2023/12/chemistry-matters/) for the chemistry building in its Tala Marg setting.
- [Singapore NParks on gulmohar](https://www.nparks.gov.sg/florafaunaweb/flora/2/8/2838), [pendulous mast trees](https://www.nparks.gov.sg/florafaunaweb/flora/3/0/3080) and [yellow flame](https://heritagetrees.nparks.gov.sg/heritagetrees/ht-2019-306/) inform shape only. These specimens are outside IISc.
- [October 2025 campus walk](https://www.youtube.com/watch?v=KaX96mwoiAM&t=0s) lists Gulmohar Marg at 00:00–01:11. [CES mini forest video](https://www.youtube.com/watch?v=eX0xpoR26y0) may help with understorey and path references. Both are leads. The walk download failed. Neither video was used for frame analysis.
- The [IISc Journal account](https://journal.iisc.ac.in/index.php/iisc/article/download/781/806#page=2) mentions a rare Shorea near Civil Engineering and carob near a basketball court. Locate the individual trees before adding them. [Campus tree geotagging report](https://www.newindianexpress.com/states/karnataka/2025/Aug/27/trees-in-bengalurus-iisc-campus-to-be-geo-tagged) is a lead for future inventory data.

## Calibration

In canopy mode the six-metre verge is measured out from each road edge. A tagged mapped tree takes priority, followed by a local stand and then the closest recognised avenue. The strip width, flowering fraction and crown dimensions are modelling choices. Blooms are illustrative throughout the year.

For the default seed, the old build at 29b202f gave a mean absolute difference of 11.09 m between generated crown tops and grid heights for the 9,012 canopy-fill trees. The updated model gives 1.88 m for 9,423 fill trees. Each run samples the grid at its own generated trunk positions and computes model height as crown radius times height factor times the near mesh's unit height. This checks consistency with the input grid. It is not an independent field accuracy measurement.
