# Rue de la Collégiale and Farel

The street view is `#collegialesteps`. The existing `#farel` and `#parviseglise` views cover the monument and square.

The two lower parking orientations, row beside the church, gap at the stair and promenade follow a visual reading of [SWISSIMAGE © swisstopo](https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2560970,1204575,2561090,1204675&WIDTH=1200&HEIGHT=1000&FORMAT=image/jpeg), latest mosaic viewed 2 January 2027, flight date unknown. The [SITN wall and stair layer](https://sitn.ne.ch/services/docs/api/WMS/) (mo7_obj_divers_mur_escalier, © SITN, same date and extent) confirms the intermediate landing and rounded island. No cantonal imagery or survey file is bundled. Local x is LV95 east minus 2,561,200 and z is 1,204,500 minus north. Levels are metres above 429 m LN02.

The hill retains mapped ways 31584708 and 31584711 (© OpenStreetMap contributors, ODbL). The upper 36 risers are split evenly around a fitted landing. The lower run has 23. The tree island top at 37.5 m and the road beneath its outer edge are fitted to the existing stair levels. Paving, edge smoothing, rails and the individual parking positions, markings and occupancy are estimates. The model does not establish parking rights or capacity.

The two stairs use continuous stone treads with an estimated 11 mm bevel. The grid follows both pitches and the level break, with up to 105 mm clearance below the stair surface. The upper east rail is fitted 1.42 m from the mapped axis to clear the projecting survey wall. Its offset, the sloping paving beside the lower house and the height of the island wall are visual estimates. Check the uphill and downhill views after terrain updates and run `node --test tests/unit/parvis.test.mjs` to check the grid triangle heights.

At the square the top stone extends 640 mm into a level patch of paving. A 4 mm reveal keeps the two rendered surfaces separate. Small shrubs occupy gaps outside the rails and two low stone beds frame the approach. The beds, shrubs and joint dimensions are proposed details, not surveyed features. Leave the lower island side clear where the retaining wall meets the rail.

The stair rails use a 38 mm grip and 28 mm posts. The coping is 190 mm wide. The three trees beside the landing and promenade keep their root positions, with smaller clusters of leaves and estimated crown radii to open views of the steps. The finer fan paving, canopy outlines, island edging and rail sections are visual estimates.

The round base and roof heights of BA8C119F follow swissBUILDINGS3D © swisstopo. Its projecting upper room, tiled courses, window spacing, corbels and lantern are interpretations of street photographs. The concealed sides remain approximate. The model keeps the surveyed wall under the added details.

The contributors' photographs and [Nfriedli’s frontal view, 2014](https://commons.wikimedia.org/wiki/File:Statue_de_Guillaume_Farel_02.jpg) inform the figure, seat and relief. The modelling is original. Only the dedication and rear date are shown. No lettering was guessed for the obscured panels. Photographs are not distributed.

### Street and promenade

The two paths and the parking tapers share the alignment of way 31695806. The model allows 4.35 m between channels and 1.5 m for each walking strip. Against the houses the path follows six parallel bays of 5.8 × 2.16 m. The other row has four groups of perpendicular bays of 2.55 × 5 m with openings at the trees. The slope of 5.8% along the straight and fall of 1.5% toward the channels are fitted to the existing relief. Widths, slopes, the shallow fan pattern and six seats facing the overlook are visual estimates from the references above.

Run scripts/prepare-hill.py for a fresh grid. It invokes scripts/pave-hill.mjs once with --grade. For a paving adjustment restore the original grid mask first to clear obsolete edges. Each material cell is 62.5 mm across. The granite edging is flush. The top of the stairs and the lower landing use separate courses. At Rue du Château, the hill paving covers the first 5.5 m of 39383476. The tunnel footpath 1125678763 reaches that same surface without a second raised strip. Check this junction from street level as well as overhead.

The Hochberg approach to 27358278 uses a fitted stone apron and a transverse edging course at the upper tread. Check the whole 2.95 m opening. The limits of the warm setts against the houses, their colour variation and the contrast of the drainage courses are visual estimates. The straight parking edges use the same metre offsets as the markings to avoid visible pixel steps.

### Lower turn and tree island

At the foot of 31584711 one curve carries the walking strip from the parking side into Rue du Château. The fitted alignment leaves about 1.71 m or more of stone including the flush curb across the middle 3 m of the flight. Sample the material every 50 mm across the stair and check for at least 1.50 m of clear paving in front. The unit test sweeps a 4.2 × 1.8 m rectangle along one estimated path through the turn. This checks only the paving under a model car. It does not establish real vehicle clearances.

The same prepared elevation grid supports the terrain, the stair bed and local details. The lower foot is 33.988 m above the model origin with a 1.6% fall beyond the first 380 mm. The intended drop from the last tread is about 167 mm. These are fitted values. The upper lane and the island remain separate. The island nose, subdued coping, gravel, rail fastenings, planting and channel grate are visual interpretations of the references above. Recheck both approaches and the overhead view after grid changes.

### Lane behind the island

The gravel deck has its own mesh. Extending its level into the underlying grid had left a ledge in the lane toward the first parked car. The lane now falls about 2.9 m over 10.4 m from the crossing, with a 1.6 m transition at each end of the fitted pitch. The grade follows the existing stair and bay levels. SWISSIMAGE and the SITN wall plan constrain the layout only. A surveyed profile along the rear lane would settle the slope. Check seven parallel traces at 100 mm intervals on the rendered triangles and inspect the view uphill from the parking row.

At the turn, mask codes 151 through 181 store signed distance from the curb in 20 mm increments. Code 166 is the channel edge. Only this narrow band uses linear filtering for the curb. The 140 mm channel and 160 mm edging are flush. The walking surface extends at least 1.72 m from the bottom step across the central 3 m, including the curb. The four sill stones sit 6 mm above that paving in the detailed view. The house-side gravel bank, stones, leaves and low planting interpret the street photographs. Their extent and dimensions are estimates.

### Promenade, garden and lights

The gravel promenade follows the three parapet runs in the hill plan. The photographs show gravel under the trees and benches up to the stone. The paving now meets the opposite face without a strip of grass. The return at 31584675 shares the estimated 43.88 m crest of the upper flight walls. The adjacent terrace is fitted to 43.35 m. The stair trench narrows inside the stone at render time. Inspect both sides from below and from Farel.

The garden walk above the turret uses the former fifth-index curb outline as a gravel footprint. Codes 36 to 63 soften the transition across about half a metre of lawn. The path width and edge treatment are estimates. Use a fresh hill export to rebuild the mask and landings. The prepared plan also stores the rounded planting island and inferred lamp locations.

The overhead fixture follows the suspended lantern in the street photographs. The tree clamp, wire sag, ironwork and bin details are visual estimates. The traditional lanterns across the road network and square are a design choice. Actual plaza photographs include modern lighting. Check the clamp in winter, when the central branch is visible, and the fixtures at dusk.

The paving pass reads the existing district planting centres. It cuts estimated earth pockets (material 35) into the new surfaces with radii of 0.46 m around 14 trunks and 0.40 m under 22 shrubs. These positions stay fixed. Run the district validator after regeneration to check the planting areas and stair clearances.
