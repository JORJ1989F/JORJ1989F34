// Force Majeure - the field guide: 500 natural disasters, each a recipe for the engine in disasters.js.
// One line per disaster: name | step + step. A step is a behaviour with settings; @ delays it by seconds.
// Produced by Jack Orville Rose Jr.

const RAW = [
['tornado', 'Tornadoes', `
Dust devil|tor r=5 v=24 h=130 t=20 c=dust s=6 sky=0 vis=.5
Great dust devil|tor r=11 v=36 h=300 t=26 c=dust s=8 sky=0 vis=.6
Dust devil swarm|tor r=5 v=26 h=120 t=24 c=dust n=6 gap=70 sky=0 vis=.5
Leaf devil|tor r=4 v=21 h=60 t=16 c=leaf s=7 sky=0 vis=.4
Snow devil|tor r=6 v=27 h=110 t=20 c=snow sky=.2 vis=.6 snow=.3
Steam devil|tor r=5 v=22 h=90 t=18 c=steam sky=.3 vis=.55
Ash devil|tor r=7 v=30 h=140 t=20 c=ash sky=.15 vis=.7
Salt devil|tor r=6 v=28 h=160 t=20 c=salt sky=0 vis=.6
Gustnado|tor r=8 v=40 h=70 t=13 c=dust s=16 sky=.6 vis=.7
Landspout|tor r=8 v=44 h=420 t=24 c=dust s=7 sky=.45
Rope tornado|tor r=6 v=48 h=440 t=24 sway=2.4 s=11
Drill bit tornado|tor r=5 v=66 h=440 t=20 sway=.5 s=15
Elephant trunk tornado|tor r=9 v=54 h=440 t=26 sway=3.2 s=8
Cone tornado|tor r=16 v=62 h=430 t=28
Stovepipe tornado|tor r=19 v=72 h=430 t=28 sway=.15
Hourglass tornado|tor r=14 v=68 h=430 t=26 sway=1.2 l=1
Wedge tornado|tor r=44 v=86 h=380 t=32 s=11
Mile-wide wedge|tor r=78 v=94 h=360 t=36 s=12
White tornado|tor r=13 v=58 h=430 t=26 c=steam sky=.4
Red dirt tornado|tor r=20 v=66 h=430 t=28 c=red
Black tornado|tor r=28 v=80 h=420 t=28 c=night sky=1
Rain-wrapped tornado|tor r=24 v=74 h=400 t=30 rain=1 vis=.8 sky=1
Invisible tornado|tor r=12 v=64 h=420 t=24 vis=.08 c=dust sky=.5
Night tornado|tor r=20 v=72 h=420 t=28 c=night sky=1 l=3
Anticyclonic tornado|tor r=12 v=52 h=430 t=24 spin=1 sway=1.6
Stationary tornado|tor r=18 v=70 h=430 t=26 s=1
Racing tornado|tor r=15 v=66 h=430 t=20 s=30
Twin tornadoes|tor r=17 v=70 h=430 t=30 n=2 gap=70
Satellite tornado|tor r=26 v=80 h=420 t=28 + tor r=6 v=56 h=430 t=20 sway=2 s=16 @5
Multi-vortex tornado|tor r=11 v=78 h=400 t=30 n=4 gap=30 spin=1
Suction-spot swarm|tor r=5 v=88 h=220 t=26 n=6 gap=26 spin=1
Tornado family|tor r=9 v=54 t=16 + tor r=16 v=66 t=18 @9 + tor r=26 v=80 t=20 @19
Tornado outbreak|tor r=15 v=68 h=430 t=36 n=6 gap=210 l=2
Dead man walking tornado|tor r=12 v=82 h=400 t=28 n=3 gap=20 spin=1 s=7
Fair-weather waterspout|tor r=6 v=32 h=420 t=26 c=water sky=.15 s=5
Tornadic waterspout|tor r=15 v=62 h=430 t=28 c=water sky=.9 rain=.4 l=1
Waterspout parade|tor r=6 v=36 h=430 t=30 c=water n=6 gap=90 sky=.5
Snowspout|tor r=9 v=40 h=420 t=24 c=snow sky=.7 snow=.7
Waterspout landfall|tor r=13 v=58 h=430 t=32 c=water s=14 sky=.8
Fire whirl|tor r=6 v=46 h=170 t=20 c=fire sky=0
Fire tornado|tor r=20 v=74 h=420 t=28 c=fire sky=.5
Ember devil swarm|tor r=4 v=36 h=90 t=22 c=fire n=6 gap=60 sky=0
Smoke tornado|tor r=14 v=56 h=420 t=24 c=night sky=.3 + fire n=4 t=30
Volcanic ash tornado|tor r=16 v=62 h=430 t=26 c=ash sky=.8 l=3
Hurricane-spawned tornado|tor r=11 v=56 h=360 t=22 rain=1 sky=1 s=18 + storm v=32 r=1 t=30
Supercell and tornado|storm v=20 r=.7 l=1.6 ha=5 gr=1 t=40 + tor r=22 v=78 t=28 @8
`],
['quake', 'Earthquakes', `
Micro-tremor|quake m=4 t=7
Light tremor|quake m=4.8 t=8
Moderate quake|quake m=5.6 t=11
Strong quake|quake m=6.4 t=14 f=1 a=1
Major quake|quake m=7.3 t=18 f=2 a=2
Great quake|quake m=8.3 t=24 f=4 a=3
Megathrust quake|quake m=9.2 t=32 f=5 a=3 fw=1.2
Strike-slip rupture|quake m=7 t=15 f=2 fw=.8
Normal-fault quake|quake m=6.7 t=14 f=2 fw=1.3 + sink r=46 d=5 s=5 soft=1
Thrust-fault quake|quake m=7.1 t=16 f=2 + sink r=60 d=-7 s=5 soft=1 up=1
Blind-thrust quake|quake m=6.8 t=15 a=2
Supershear rupture|quake m=7.7 t=9 f=3
Slow-slip event|quake m=6.2 t=30 slow=1
Shallow quake|quake m=6.5 t=9 f=3 fw=1.2
Deep-focus quake|quake m=7.4 t=26 slow=1
Doublet quake|quake m=6.9 t=12 f=1 + quake m=7 t=12 f=1 @15
Foreshock and mainshock|quake m=5.6 t=7 + quake m=7.8 t=20 f=3 a=2 @11
Aftershock storm|quake m=7.2 t=12 f=1 a=6
Earthquake swarm|quake m=5.9 t=36 sw=1
Volcanic tremor|quake m=5.2 t=30 slow=1 + geyser h=26 t=20 @6
Rolling long-period quake|quake m=7.5 t=30 slow=1 f=1
Liquefaction quake|quake m=7 t=20 liq=1 a=1
Sand boils|quake m=5.9 t=18 liq=1 + geyser h=9 n=6 mud=1 cold=1 t=16 rad=110
Lateral spreading|quake m=6.8 t=18 liq=1 f=4 fw=.7
Fissure quake|quake m=7 t=18 f=7
Great rift opening|quake m=7.4 t=22 f=4 fw=2.6
Fire quake|quake m=7.2 t=18 f=2 fire=5 gas=1 a=1
Landslide quake|quake m=6.9 t=15 f=1 + slide k=rock v=6 r=26 n=3 @4
Avalanche quake|quake m=6.3 t=12 + slide k=snow v=6 r=30 n=2 peak=1 @4
Tsunami quake|quake m=7.6 t=22 slow=1 + wave a=13 @6
Offshore quake|quake m=7.2 t=16 + wave a=7 w=60 @5
Outer-rise quake|quake m=7.7 t=18 + wave a=10 tr=.9 @5
Lake-tilting quake|quake m=6.9 t=14 + flood src=lake q=1.2 burst=9 t=22 wet=0 @4
Dam-breaking quake|quake m=6.8 t=14 f=1 + flood src=hill q=2.6 burst=10 t=30 wet=0 @5
Ice quake|quake m=5.3 t=9 f=2 fw=.6 + temp fr=.8 t=24
Frost quake|quake m=4.9 t=5 f=1 fw=.5 + temp fr=.5 sn=.2 t=18
Reservoir-triggered quake|quake m=6.1 t=12 a=2 + flood src=lake q=.8 t=20 wet=0 @3
Caldera quake|quake m=6.4 t=18 f=3 lava=1
Earthquake lights|quake m=6.8 t=16 f=1 + solar au=.8 sp=5 t=24
Island-splitting quake|quake m=9.6 t=36 f=9 fw=2 a=4
`],
['wave', 'Tsunamis and waves', `
Minor tsunami|wave a=3 w=50 n=2
Moderate tsunami|wave a=6 w=60
Major tsunami|wave a=11 w=70
Great tsunami|wave a=17 w=80
Megatsunami|wave a=34 w=90 n=2
Island-topping wave|wave a=62 w=105 n=1 tr=.2
Teletsunami|wave a=8 w=150 n=5 d=1300
Tsunami wave train|wave a=9 w=46 n=6
Leading-trough tsunami|wave a=11 w=80 tr=1.1
Leading-crest tsunami|wave a=11 w=80 tr=0
Tsunami bore|wave a=8 w=28 n=3
Double tsunami|wave a=9 + wave a=13 @22
Converging tsunamis|wave a=10 dir=-1.7 + wave a=10 dir=3 @2
Slow tsunami|wave a=9 w=210 n=2
Meteotsunami|storm v=26 r=.4 t=30 + wave a=5 w=54 n=4 dark=.5 @3
Volcanic tsunami|volc p=.8 ash=.4 b=2 t=30 + wave a=12 @3
Flank-collapse tsunami|slide k=rock v=12 r=40 peak=1 n=2 + wave a=19 w=60 dir=1.2 @7
Submarine landslide tsunami|quake m=5.8 t=9 + wave a=13 w=48 n=2 @5
Iceberg-calving wave|berg s=26 t=26 + wave a=7 w=34 n=3 @4
Asteroid-splash wave|met d=15 ang=60 fire=0 + wave a=14 w=56 @5
Rogue wave|wave a=13 w=17 n=1 tr=.6 dark=.5 siren=0
Three sisters waves|wave a=11 w=18 n=3 tr=.3 dark=.4 siren=0
Sneaker waves|wave a=4 w=26 n=4 siren=0 + wave a=5.5 w=26 @14
Storm swell|storm v=24 r=.2 d=.5 t=34 + wave a=5 w=30 n=6
Giant winter swell|storm v=28 d=.6 cold=.2 t=34 + wave a=8 w=36 n=6
King tide|storm v=6 d=.1 s=2.6 t=34
Storm surge|storm v=34 r=.8 s=5.5 t=42
Extreme surge|storm v=48 r=1 s=8.5 t=46
Harbor seiche|wave a=2.4 w=30 n=6 siren=0 t=40
Lake seiche|flood src=lake q=.6 burst=12 t=18 wet=.1
Tidal bore|wave a=4.6 w=20 n=5 tr=0 siren=0
Edge-wave resonance|wave a=5 w=38 n=6 dir=-1.2 + wave a=5 w=38 n=6 dir=-2 @3
Underwater explosion wave|geyser h=90 blast=20 r=20 t=9 + wave a=7 w=40 @3
Night tsunami|storm d=1 v=14 l=1 t=40 + wave a=14
Black-water tsunami|wave a=13 w=60 n=4 + bloom c=black t=50
`],
['volcano', 'Volcanoes', `
Hawaiian eruption|volc lava=.9 b=1 jet=2.4 ash=0 p=.2 t=36
Lava fountain|volc lava=.7 jet=4 b=2 ash=.05 p=.15 t=28
Strombolian eruption|volc b=9 bv=.7 lava=.3 jet=2 ash=.1 p=.3 H=200 t=30
Vulcanian eruption|volc b=14 bs=1.3 blast=14 ash=.5 p=1 H=520 t=26 l=1
Pelean eruption|volc py=4 p=.8 H=380 ash=.6 t=34 l=1
Sub-Plinian eruption|volc p=1 H=680 b=8 ash=.6 t=36 l=2 py=1
Plinian eruption|volc p=1 H=860 w=40 b=12 ash=.85 t=42 l=5 py=2
Ultra-Plinian eruption|volc p=1 H=1050 w=60 b=20 bs=1.4 ash=1 t=48 l=9 py=5 blast=30
Supereruption|volc p=1 H=1200 w=90 b=26 bs=1.8 ash=1 t=54 l=12 py=8 blast=58 lava=.8
Surtseyan eruption|volc vent=1 p=.9 H=300 c=dark b=8 ash=.3 t=30 cone=14
Phreatic explosion|geyser h=80 blast=16 r=16 t=12 mud=1 + volc vent=1 p=.8 H=220 c=steam t=14 glow=0
Phreatomagmatic eruption|volc vent=1 blast=18 p=1 H=420 b=10 ash=.5 t=28 l=2
Icelandic fissure eruption|volc vent=1 lava=1.3 ln=4 jet=3 ash=.05 p=.2 H=140 c=steam t=34
Flood basalt|volc vent=1 lava=2.4 ln=5 ls=1.4 jet=2 ash=.15 p=.3 t=46
Curtain of fire|quake m=5 t=8 f=2 lava=1 + volc vent=1 lava=1 jet=5 ln=5 ash=0 p=.1 t=30
Lateral blast|volc blast=44 py=6 p=1 H=700 ash=.8 t=34 l=3
Caldera collapse|volc p=1 H=900 w=60 b=14 ash=1 t=36 l=6 + sink r=95 d=70 s=8 @14 + quake m=7 t=14 f=3 @12
Dome collapse|volc py=5 p=.6 H=300 ash=.5 t=28 + slide k=rock v=9 r=34 peak=1
Lava dome growth|volc cone=22 lava=.3 p=.3 H=160 c=steam ash=.05 t=34
Pyroclastic flow|volc py=3 p=.5 H=260 ash=.5 t=24
Pyroclastic surge ring|volc py=9 p=.6 H=300 ash=.7 t=30
Block-and-ash flow|volc py=3 b=5 p=.5 ash=.5 t=26 + rock n=26 s=2.6
Ash venting|volc p=.6 H=340 ash=.6 t=30 glow=0
Ash fall|storm v=6 as=1 d=.9 fog=5 t=34
Volcanic lightning storm|volc p=1 H=640 l=22 ash=.7 b=4 t=32
Lava bombs|volc b=30 bs=1.2 bv=1.1 p=.4 H=260 ash=.2 t=26
Pumice rain|volc p=1 H=640 b=22 bs=.6 bv=1.3 ash=.7 t=30
Lava flow to town|volc lava=2 ln=3 ls=1.3 p=.2 H=160 c=steam ash=.05 t=48
Slow aa lava flow|volc lava=1.3 ln=2 ls=.6 p=.1 ash=0 t=46
Fast pahoehoe flow|volc lava=1.2 ln=3 ls=1.9 p=.1 ash=0 t=36
Lava lake overflow|volc lava=1.7 ln=5 jet=1 p=.2 H=120 c=steam ash=0 t=36
Lava delta collapse|volc lava=1.6 ln=3 ls=1.5 t=36 p=.1 ash=0 + geyser h=70 blast=14 t=10 @18
Littoral explosion|geyser h=60 n=3 blast=10 r=14 t=14 rad=60 + volc vent=1 lava=.8 p=.3 H=120 c=steam t=20
New volcano is born|volc vent=1 cone=30 b=10 lava=.6 jet=2.4 p=.8 H=380 ash=.4 t=46 l=1 + quake m=5.6 t=10 f=1
Cinder cone eruption|volc vent=1 cone=20 b=14 bs=.7 bv=.7 jet=3 p=.4 H=220 ash=.2 t=36
Maar explosion|volc vent=1 blast=30 p=.9 H=300 ash=.4 c=dark t=20
Diatreme blast|volc vent=1 blast=24 jet=4 b=16 p=1 H=620 ash=.5 t=24
Submarine eruption|volc vent=1 p=.8 H=240 c=steam b=3 ash=.1 t=30
Underwater supervolcano|volc vent=1 blast=46 p=1 H=900 w=46 c=steam l=16 ash=.6 t=36 + wave a=15 @8
Island-building eruption|volc vent=1 cone=52 b=8 lava=1 p=.8 H=340 c=steam ash=.2 t=46
Pumice raft|volc vent=1 p=.5 H=160 c=steam ash=.1 t=26 + bloom c=milk t=34
Carbonatite eruption|volc lava=1.1 ls=2.4 ln=3 jet=.8 ash=0 p=.1 c=night t=34
Twin-vent eruption|volc b=8 lava=.8 p=.9 H=480 ash=.5 t=34 + volc vent=1 b=6 lava=.7 p=.7 H=300 ash=.3 t=32 @2
Volcanic smog|gas c=yellow haze=.8 t=36 + volc p=.4 H=200 c=steam ash=0 t=34
Sulfur gas burst|gas c=yellow haze=.4 t=30 kill=2
Blue sulfur flames|fire n=10 rad=40 hot=.25/.5/3 t=34 + gas c=blue t=30
Hydrothermal explosion|geyser h=54 blast=12 n=4 r=14 rad=70 t=16
Glacier-melting eruption|volc p=.9 H=520 c=steam b=5 ash=.4 t=34 + flood src=hill q=2.4 t=26 @7
Volcanic winter|volc p=1 H=940 ash=.9 l=4 t=30 + temp fr=.9 sn=.7 cov=.9 t=40 @16
Rootless cone field|geyser h=26 n=8 rad=130 cone=2 t=24 r=8
`],
['storm', 'Hurricanes and wind', `
Tropical depression|storm v=16 r=.7 d=.6 t=32
Tropical storm|storm v=26 r=.9 s=1.4 t=38 fl=.15
Category 1 hurricane|storm v=36 r=1 s=2.2 eye=1 rot=.5 t=50 fl=.2
Category 2 hurricane|storm v=44 r=1 s=3.2 eye=1 rot=.5 t=52 fl=.25
Category 3 hurricane|storm v=52 r=1 s=4.4 eye=1 rot=.5 t=54 fl=.3 l=.3
Category 4 hurricane|storm v=62 r=1 s=6 eye=1 rot=.5 t=56 fl=.35 l=.4
Category 5 hurricane|storm v=74 r=1 s=8 eye=1 rot=.5 t=60 fl=.4 l=.5
Hypercane|storm v=104 r=1 s=13 eye=1 rot=.6 t=62 fl=.6 l=3 d=1
Super typhoon|storm v=80 r=1 s=8.6 eye=1 rot=-.5 t=58 fl=.6 l=.6
Stalled hurricane|storm v=42 r=1 s=4 t=72 fl=.9
Fast-moving hurricane|storm v=66 r=1 s=5 eye=1 rot=.5 t=32
Pinhole-eye hurricane|storm v=78 r=1 s=6 eye=1 rot=.9 t=46 l=1
Annular hurricane|storm v=60 r=1 s=5 eye=1 t=56
Medicane|storm v=34 r=.9 s=2 eye=1 rot=.5 t=40 l=1
Polar low|storm v=36 sn=.8 cold=.4 t=38 fog=5
Extratropical cyclone|storm v=34 r=.8 s=1.8 rot=.3 t=46
Bomb cyclone|storm v=48 r=.4 sn=.7 cold=.4 s=2.6 t=46
Nor'easter|storm v=36 r=.5 sn=.6 s=3 t=48
Sting jet|storm v=30 r=.6 t=34 + storm v=62 r=.6 t=11 ramp=2 @12
Derecho|storm v=52 r=.9 l=2.6 gr=1 t=26 ramp=2
Squall line|storm v=38 r=1 l=2 t=24 ramp=2
Severe thunderstorm|storm v=26 r=1 l=2.4 ha=3 t=32
Rotating supercell|storm v=30 r=.9 l=3 ha=7 gr=1 t=38
Mesoscale convective storm|storm v=30 r=1 l=2.6 fl=.6 t=52
Downburst|burst v=52 r=130 t=11
Microburst|burst v=64 r=70 t=8
Macroburst|burst v=58 r=230 t=16
Wet microburst|burst v=60 r=80 t=9 + flood src=rain q=1.4 t=12
Dry microburst|burst v=60 r=80 t=9 dry=1
Heat burst|burst v=46 r=140 t=12 dry=1 + temp dry=.8 t=22
Microburst cluster|burst v=54 r=70 + burst v=60 r=80 @4 + burst v=66 r=90 @8
Haboob|storm v=30 du=1 d=.3 fog=9 t=36 ramp=4
Red haboob|storm v=34 du=1 du2=1 d=.35 fog=10 t=36 ramp=4
Sandstorm|storm v=28 du=.8 d=.15 fog=6 dry=.3 t=36
Black blizzard dust storm|storm v=36 du=.9 d=.9 fog=11 dry=.6 t=40
Saharan dust plume|storm v=12 du=.7 d=.05 fog=5 t=36
Santa Ana winds|storm v=34 d=0 dry=.8 gust=1 t=36
Foehn windstorm|storm v=38 d=.1 dry=.5 gust=1 t=34
Chinook windstorm|storm v=36 d=.1 dry=.3 gust=1 t=32
Bora wind|storm v=44 d=.1 cold=.3 gust=1 t=34
Katabatic wind|storm v=54 sn=.4 cold=.6 d=.2 t=34
Williwaw|storm v=20 d=.4 t=24 + burst v=62 r=110 dry=1 @6
Sirocco|storm v=26 du=.5 dry=.6 d=.05 t=34
Gale|storm v=24 r=.3 d=.5 t=30
Monsoon burst|storm v=20 r=1 fl=1.1 l=.8 t=48
Atmospheric river|storm v=22 r=1 fl=1.4 s=1 t=54
Thundersnow|storm v=22 sn=1 l=1.8 cold=.4 fog=6 t=36
Twin hurricanes|storm v=54 r=1 s=5 eye=1 rot=.5 t=36 + storm v=62 r=1 s=6 eye=1 rot=-.5 t=40 @32
Jet stream touchdown|storm v=92 d=.2 gust=1 t=26 ramp=5
`],
['flood', 'Floods and rain', `
Cloudburst|flood src=rain q=2 t=22
Flash flood|flood src=hill q=1.6 t=28
Desert flash flood|flood src=hill q=1.8 burst=6 t=22 wet=.1 + temp dry=.7 t=26
River flood|flood src=river q=.9 t=46
Hundred-year flood|flood src=river q=1.7 t=52
Thousand-year flood|flood src=river q=2.8 t=56
Slow-rise flood|flood src=river q=.55 t=66
Lake outburst flood|flood src=lake q=1.8 burst=14 t=36 wet=.2
Glacial lake outburst|flood src=hill q=3.2 burst=12 t=30 wet=.1 + temp fr=.4 t=30
Subglacial flood|flood src=hill q=2.8 burst=8 t=34 wet=.2 + volc p=.5 H=260 c=steam ash=.1 t=26
Landslide-dam burst|slide k=mud v=5 r=26 + flood src=hill q=3 burst=14 t=28 @8
Ice-jam flood|berg s=9 n=6 v=14 t=26 fr=.5 + flood src=river q=1.6 burst=8 t=32 wet=.1 @4
Log-jam flood|flood src=river q=1.5 burst=10 t=30
Levee breach|flood src=point q=2.4 r=16 burst=9 t=34
Snowmelt flood|flood src=river q=1.2 t=44 wet=0 + temp dry=.2 t=30
Rain-on-snow flood|storm sn=.9 v=12 cold=.3 t=20 + flood src=rain q=1.5 t=34 @16
Coastal flood|storm v=24 r=.5 s=3.4 t=42
Compound flood|storm v=30 r=1 s=4 fl=.6 t=50 + flood src=river q=1.2 t=44 @4
Urban flash flood|flood src=rain q=2.6 t=30
Storm-drain overflow|geyser h=9 n=8 cold=1 rad=120 t=26 + flood src=rain q=1.3 t=30
Groundwater flood|flood src=point q=.7 r=34 t=44 wet=0
Spring flood|geyser h=12 n=5 cold=1 rad=90 t=30 + flood src=point q=.8 t=36 wet=.1
Rain bomb|flood src=rain q=4 t=16 + burst v=44 r=150
Training thunderstorms|storm v=18 r=1 l=2 fl=1 t=26 + storm v=18 r=1 l=2 fl=1.2 t=26 @26
Forty-day rain|flood src=rain q=1.1 t=80
Freezing deluge|storm v=16 r=1 cold=.5 fl=.9 t=36
Black rain|storm v=12 r=1 as=.5 d=1 fl=.6 t=34
Blood rain|storm v=14 r=1 du=.5 du2=1 fl=.6 t=34
Mud rain|storm v=16 r=.9 du=.8 fl=.5 t=34
Megaflood|flood src=hill q=6 burst=26 r=60 t=40
Great inland sea|storm v=14 r=1 s=9 fl=.6 t=66 ramp=14
Rising seas|storm v=5 d=0 s=5 t=60 ramp=14
Delta drowning|storm v=20 r=.6 s=6 t=54 + flood src=river q=1.6 t=48
`],
['fire', 'Wildfires', `
Brush fire|fire n=1 t=50
Grass fire|fire n=3 k=1.7 w=11 t=40
Forest fire|fire n=4 k=1.2 t=60 rad=30
Surface fire|fire n=5 k=.6 t=60 rad=50
Crown fire|fire n=6 k=2 sp=.6 w=14 t=56
Running crown fire|fire n=8 k=2.8 sp=1 w=22 t=48 line=120
Ground fire|fire n=3 k=.35 t=80
Peat fire|fire n=5 k=.3 haze=.8 t=80 rad=70
Smoldering peat smog|fire n=8 k=.25 haze=1 t=80 rad=120 + gas c=smog haze=.8 t=50
Spot-fire storm|fire n=16 rad=280 k=1.3 sp=2 w=16 t=56
Ember blizzard|fire n=6 k=1.5 sp=5 w=26 t=50
Fire front|fire n=20 line=420 k=1.8 w=16 t=60
Wind-driven firestorm|fire n=14 line=240 k=3 sp=2.4 w=32 dry=.7 t=56
Firestorm|fire n=18 rad=90 k=3 sp=2 w=12 whirl=2 t=60
Megafire|fire n=30 rad=360 k=2.4 sp=2 w=18 dry=.6 whirl=1 t=80
Gigafire|fire n=60 rad=560 k=3 sp=3 w=22 dry=.9 whirl=2 haze=.4 t=90
Town-edge fire|fire n=10 line=200 k=2 sp=1.6 w=20 t=56
City conflagration|fire n=16 rad=150 k=3.4 sp=2 w=14 t=70
Hillside blowup|fire n=8 k=3.2 w=24 dry=.4 t=44
Cornfield fire|fire n=5 rad=40 k=2.2 w=13 dry=.5 t=40
Orchard fire|fire n=6 rad=50 k=1.4 w=8 t=46
Boreal zombie fire|temp fr=.4 sn=.3 t=24 + fire n=8 rad=170 k=.8 t=60 @8
Lightning-sparked fires|ltn n=2.4 r=320 rain=0 d=.5 t=16 + fire n=7 rad=300 k=1.4 t=60 @6
Dry-lightning siege|ltn n=5 r=420 rain=0 d=.5 pw=1.2 t=30 + fire n=6 rad=380 k=1.6 dry=.6 t=70 @3
Lava-lit fire|volc lava=1.3 ln=3 ls=1.5 p=.2 ash=.05 t=36 + fire n=6 k=1.6 t=56 @8
Meteor-lit fire|met d=3 n=12 rad=230 gap=.5 + fire n=8 rad=200 k=1.5 t=56 @5
Coal seam fire|fire n=6 rad=60 k=.4 t=70 + sink r=16 d=9 n=4 rad=60 gap=5 + gas c=smog t=40
Methane seep fire|geyser h=14 n=6 fl=1 rad=80 t=36 r=6
Oil seep fire|geyser h=30 oil=1 fl=1 n=3 rad=60 t=36
Burning gas crater|sink r=26 d=22 + geyser h=22 n=8 fl=1 rad=22 t=40 @4
Eternal flame outbreak|geyser h=8 n=12 fl=1 rad=200 t=40 r=5
Fire-cloud thunderstorm|fire n=22 rad=140 k=2.4 whirl=1 t=60 + ltn n=1.6 r=300 rain=.1 d=.9 t=34 @14
Fire whirl field|fire n=20 rad=130 k=2.2 whirl=8 t=56
Fire and derecho|fire n=8 rad=100 k=2 t=56 + storm v=48 d=.4 dry=.6 t=24 ramp=2 @9
Nighttime inferno|fire n=20 rad=180 k=2.4 sp=1.6 t=60 + storm d=1 v=16 t=50
Smoke season|storm v=4 as=.2 d=.35 fog=6 du=.5 t=50 + fire n=12 rad=480 k=.7 t=60
`],
['slide', 'Landslides and avalanches', `
Rockfall|rock n=12 s=1.8
Single giant boulder|rock n=1 s=6.5
Boulder stampede|rock n=60 s=1.6 gap=.1 w=40
Cliff collapse|slide k=rock v=8 r=22 + rock n=16 s=2.8
Rockslide|slide k=rock v=6 r=28
Rock avalanche|slide k=rock v=11 r=42 s=1.15
Sturzstrom|slide k=rock v=16 r=52 s=1.2 peak=1 + quake m=5.2 t=9
Debris slide|slide k=mud v=5 r=24
Debris flow|slide k=mud v=5 r=20 feed=.7 s=1.2 rain=.5
Debris avalanche|slide k=rock v=13 r=48 peak=1 s=1.15
Mudslide|slide k=mud v=6 r=26 rain=.8
Mudflow|slide k=mud v=4 r=18 feed=1.2 s=1.3 rain=.6
Hyperconcentrated flow|slide k=mud v=3 r=18 feed=1.2 s=1.3 + flood src=hill q=1.6 t=22
Earthflow|slide k=mud v=7 r=34 s=.45
Slow soil creep|slide k=mud v=4 r=52 s=.2 t=46
Rotational slump|sink r=40 d=11 s=6 soft=1 + slide k=mud v=5 r=26 @2
Translational slide|slide k=rock v=5 r=48 s=.8
Quick-clay slide|slide k=mud v=9 r=44 s=1.35 n=2 + sink r=50 d=7 soft=1 s=4
Loess slide|slide k=mud v=7 r=36 s=1.1 + storm du=.7 v=14 d=.1 fog=4 t=18
Lahar|slide k=mud peak=1 v=8 r=26 feed=1.6 s=1.35 t=34
Rain-triggered lahar|storm v=16 r=1 fl=.4 t=34 + slide k=mud peak=1 n=3 v=5 r=20 feed=1 s=1.3 @7
Volcano flank collapse|slide k=rock peak=1 n=3 v=16 r=44 + quake m=6 t=12 f=1
Slab avalanche|slide k=snow v=5 r=40 sn=.4
Loose-snow avalanche|slide k=snow v=2.4 r=16 sn=.4
Powder avalanche|slide k=snow v=7 r=46 s=1.12 sn=.6
Wet-snow avalanche|slide k=snow v=7 r=30 s=.7 rain=.3
Glide avalanche|slide k=snow v=6 r=36 s=.8 sn=.2
Ice avalanche|slide k=snow v=8 r=26 peak=1 + rock n=26 s=2.4 ice=1
Slushflow|slide k=snow v=6 r=24 feed=.9 s=1.2 rain=.5 + flood src=hill q=1 t=18 wet=.2
Cornice fall|rock n=10 s=2.4 ice=1 + slide k=snow v=4 r=26 @2
Serac collapse|rock n=20 s=3.4 ice=1 gap=.2
Avalanche cycle|storm sn=1 v=22 cold=.4 fog=5 t=36 + slide k=snow v=5 r=32 n=2 @8 + slide k=snow v=6 r=36 n=2 peak=1 @20
Rain-soaked landslides|storm r=1 v=14 fl=.5 t=40 + slide k=mud v=5 r=22 n=2 @8 + slide k=mud v=6 r=24 n=2 @18
Post-fire debris flow|fire n=8 rad=60 k=1.8 t=20 + slide k=mud v=5 r=26 feed=1 s=1.3 rain=.9 @18
Coastal bluff failure|slide k=mud v=8 r=26 rad=90 + storm v=26 d=.5 s=1.4 t=26
Submarine slope failure|sink r=60 d=20 s=5 soft=1 + wave a=6 w=40 @4
Landslide into the lake|slide k=rock v=9 r=36 + flood src=lake q=1 burst=20 t=18 wet=0 @6
Mountain falls down|slide k=rock peak=1 n=5 v=22 r=52 s=1.1 + quake m=7 t=20 f=2
`],
['ice', 'Snow, ice and hail', `
Snow squall|storm sn=1 v=22 fog=8 cold=.2 t=20 ramp=2
Heavy snowfall|storm sn=1 v=7 fog=4 cold=.3 t=44
Blizzard|storm sn=1 v=26 fog=9 cold=.5 t=44
Ground blizzard|storm sn=.5 v=32 d=.1 fog=6 cold=.5 t=34
Whiteout|storm sn=1 v=20 fog=17 cold=.5 t=34
Superblizzard|storm sn=1 v=42 fog=12 cold=.8 t=52 s=1.6
Lake-effect snow|storm sn=1 v=16 fog=6 cold=.3 t=48 d=.5
Ice storm|storm r=.8 v=14 cold=.9 t=40 + solar out=.9 sp=3 t=36 @7
Freezing rain|storm r=.7 v=9 cold=.7 t=36
Sleet storm|storm r=.5 sn=.5 v=20 cold=.4 t=32
Black ice|temp fr=.7 t=30 cov=.3
Flash freeze|temp fr=1 v=20 fog=1 t=26 pop=.5
Cold wave|temp fr=.6 t=44 v=10
Polar vortex outbreak|temp fr=1 sn=.4 v=26 fog=2 cov=.7 t=48 pop=.6
Ice fog|temp fr=.6 fog=9 t=36
Diamond dust|temp fr=.5 sn=.18 cov=.1 t=30
Killing frost|temp fr=.3 t=24 + gas c=white t=20 kill=.5
Hard freeze and burst pipes|temp fr=.8 pop=3 t=30
Pea hail|hail d=1 n=150 t=20
Golf-ball hail|hail d=4.4 n=110 t=22
Baseball hail|hail d=7 n=90 t=22
Softball hail|hail d=10 n=80 t=22
Record giant hail|hail d=20 n=50 t=22
Wind-driven hail|hail d=5 n=130 w=40 t=20
Hail drift|hail d=2 n=170 pile=5 t=28
Ice-block fall|met k=ice d=2 n=16 rad=150 gap=.6 v=120
Megacryometeor|met k=ice d=5 n=1 v=130
Icicle fall|hail d=9 n=30 r=130 t=16 + temp fr=.6 t=22
Ice shove|berg s=8 n=7 v=16 t=24 fr=.8
Iceberg collision|berg s=30 t=34 fr=.4
Iceberg armada|berg s=17 n=6 t=40 fr=.6
Glacier surge|slide k=snow v=14 r=52 s=.4 feed=.8 t=44
Glacier calving|rock n=16 s=3.8 ice=1 + wave a=5 w=30 n=3 @4
Sea freezes over|temp fr=1 t=50 cov=.3
Permafrost collapse|temp dry=.2 t=26 + sink r=24 d=8 n=7 rad=200 gap=2 soft=1 wet=1
Frost heave|sink r=15 d=-2.6 n=9 rad=200 gap=1 up=1 soft=1 + temp fr=.6 t=24
Pingo burst|sink r=20 d=-12 s=7 soft=1 up=1 + geyser h=40 blast=14 cold=1 t=8 @9
Snow roller storm|rock n=18 s=1.5 ice=1 w=70 gap=.5 + storm sn=.4 v=30 d=.2 t=22
Hailstorm and tornado|hail d=7 n=90 t=26 + tor r=16 v=66 t=24 @7
New ice age|temp fr=1 sn=1 v=22 fog=3 cov=1 t=80 + berg s=20 n=4 t=50 @12
`],
['sky', 'Lightning and space weather', `
Single lightning strike|ltn n=0 r=0 t=4 d=.6 rain=.2
Forked lightning|ltn n=1.6 r=120 t=16
Thunderstorm|ltn n=2.4 r=300 t=26 rain=.9
Lightning barrage|ltn n=8 r=220 t=20
Lightning siege|ltn n=16 r=360 t=26 pw=1.2
Superbolt|ltn n=0 r=0 t=5 pw=3 rain=.3
Positive giant|ltn n=.4 r=30 pw=2.2 t=10 d=.3 rain=0
Bolt from the blue|ltn n=.1 r=40 pw=1.8 t=7 d=0 rain=0
Dry lightning|ltn n=2.6 r=340 rain=0 d=.5 t=24
Ball lightning|ltn ball=1 n=.3 r=60 t=18
Ball lightning swarm|ltn ball=7 n=.4 r=120 t=22
Upward lightning|ltn up=1 n=1.2 t=16
Spider lightning|ltn air=1 n=2 r=260 t=18 rain=.3
Everlasting lightning storm|ltn n=5 r=200 t=70 rain=.3
Minor geomagnetic storm|solar au=.6 out=.15 t=34
Severe geomagnetic storm|solar au=1.2 out=.7 sp=2 t=40
Solar superstorm|solar au=2.4 out=1.4 sp=9 t=48
Coronal mass ejection|solar flash=.3 au=1.8 out=1.1 sp=5 t=44
Solar flare radio blackout|solar flash=.5 out=.8 sp=2 t=26
Blood-red aurora storm|solar au=2 out=.9 sp=4 tint=1.5/.5/.5 t=44
Superflare|solar flash=1 burn=26 out=1.4 sp=8 au=2 t=44
Nearby supernova|solar flash=1 burn=10 au=1.6 out=1 tint=.8/.9/1.3 t=46
Gamma-ray burst|solar flash=1 burn=44 out=1.4 sp=6 tint=1.3/1/.55 t=40
Impact winter sky|solar dim=1 out=.6 t=50 + temp fr=.9 sn=.5 cov=1 t=46 @6
`],
['impact', 'Impacts from space', `
Meteorite strike|met d=2 ang=60
Iron meteorite|met d=3.4 k=iron ang=70 v=260 e=3.8
Stony meteorite|met d=4 ang=45
Bolide airburst|met d=9 air=220 ang=25
Low airburst|met d=13 air=110 ang=30 fire=1
Forest-flattening airburst|met d=17 air=170 ang=30 fire=1 e=4
Fireball swarm|met d=2 n=26 rad=330 gap=.5
Meteor shower|met d=1.2 n=46 rad=420 gap=.4
Meteor storm|met d=1.6 n=120 rad=460 gap=.16
Green fireball|met d=7 green=1 ang=30
Earth-grazing fireball|met d=8 ang=11 v=300 air=60
Small asteroid|met d=7 ang=50
Asteroid|met d=11 ang=50
City-killer asteroid|met d=24 ang=55
Island-killer asteroid|met d=38 ang=60 v=240
Binary asteroid|met d=12 + met d=9 @1.4
Asteroid chain|met d=8 + met d=9 @2.4 + met d=10 @4.8 + met d=11 @7.2
Rubble-pile asteroid|met d=5 n=22 rad=110 gap=.12
Vertical impact|met d=13 ang=88
Oblique impact|met d=13 ang=16
Hypervelocity impactor|met d=8 v=460 e=5 ang=50
Comet fragment|met k=ice burn=1 d=14 e=3
Comet nucleus|met k=ice burn=1 d=26 e=3 ang=40
Shattered comet train|met k=ice burn=1 d=9 n=9 rad=260 gap=1.4
Ocean impact|met d=17 ang=60 + wave a=12 @7
Harbor impact|met d=12 ang=65 fire=.3 + wave a=7 w=44 @5
Volcano-triggering impact|met d=13 ang=60 + volc b=14 lava=1 p=1 H=620 ash=.6 l=2 t=34 @7
Quake-triggering impact|met d=14 ang=60 + quake m=7.6 t=18 f=3 a=2 @3
Impact firestorm|met d=13 fire=3 + fire n=24 rad=260 k=2.6 sp=2 whirl=1 t=56 @5
Ejecta fallback|met d=15 + met d=1.6 n=70 rad=330 gap=.14 @8
Tektite rain|met d=1 n=90 rad=360 gap=.12 v=140
Lunar debris fall|met d=6 n=16 rad=420 gap=1.2
Ring collapse meteor rain|met d=2.6 n=90 rad=480 gap=.28 ang=24
Extinction event|met d=44 ang=60 v=260 reach=7 fire=3 + wave a=30 @9 + storm as=1 d=1 fog=7 v=16 t=50 @10
`],
['earth', 'Ground, gas, heat and swarms', `
Sinkhole|sink r=20 d=20
Giant sinkhole|sink r=48 d=42 s=5
Sinkhole cluster|sink r=16 d=14 n=9 rad=150
Cover-collapse sinkhole|sink r=26 d=24 s=.9
Slow subsidence|sink r=80 d=7 s=16 soft=1
Flooded sinkhole|sink r=30 d=22 wet=1 s=4
Cenote opening|sink r=22 d=34 wet=1 s=2
Salt-dome collapse|sink r=54 d=30 wet=1 s=7 + gas c=white t=20
Lava-tube collapse|sink r=13 d=12 n=8 rad=140 gap=.6
Ground uplift|sink r=90 d=-13 s=10 soft=1 up=1
Bulging ground|sink r=46 d=-17 s=8 soft=1 up=1 + quake m=5 t=12
Earth fissures|quake m=4.4 t=9 f=6 fw=.7 + temp dry=.5 crack=2 t=24
Geyser|geyser h=46 t=24
Giant geyser|geyser h=110 r=18 t=26
Geyser field eruption|geyser h=36 n=9 pulse=1 rad=130 t=32
Steam explosion|geyser h=60 blast=13 t=12
Mud volcano|geyser h=20 mud=1 cone=9 t=36
Mud geyser|geyser h=40 mud=1 n=3 t=26
Asphalt volcano|geyser h=14 oil=1 cone=7 t=34
Limnic eruption|gas c=white t=36 kill=2 + geyser h=70 cold=1 r=20 t=9
Methane burst|geyser h=50 fl=1 blast=12 t=14
Hydrogen sulfide cloud|gas c=green t=32 kill=2
Killer smog|gas c=smog haze=1 t=44
Dense fog|storm v=2 d=.25 fog=15 t=36
Heat wave|temp dry=.7 haze=1 out=.3 t=44
Heat dome|temp dry=1 haze=1.4 out=.6 fire=1 t=52
Extreme wet-bulb heat|temp dry=.4 haze=2.4 out=.5 t=44
Drought|temp dry=1 crack=2 t=56 low=1.5
Megadrought|temp dry=1.3 crack=6 low=4 fire=2 t=70
Desertification|temp dry=1.3 crack=3 t=50 + storm du=.8 v=18 d=0 fog=5 t=34 @14
Locust swarm|swarm k=locust n=16 t=44
Locust plague|swarm k=locust n=42 t=56 eat=2
Bark-beetle outbreak|swarm k=beetle n=22 h=.3 v=8 eat=2.4 t=48
Moth invasion|swarm k=moth n=20 v=9 t=36 eat=.8
Mayfly emergence|swarm k=moth n=26 v=6 h=.8 s=.8 eat=0 t=30
Killer bee swarm|swarm k=bee n=10 v=20 eat=0 t=30
Bird storm|swarm k=bird n=16 v=24 h=2 s=2.4 eat=0 t=34
Bat exodus|swarm k=bat n=20 v=22 h=2 s=1.8 eat=0 t=34
Red tide|bloom c=red t=44 + gas c=brown t=20 kill=.2
Toxic algae bloom|bloom c=green t=44
Glowing milky sea|bloom c=glow glow=1 t=44
Dead zone|bloom c=black t=44
`],
['chain', 'Chain reactions', `
Quake, tsunami and fire|quake m=8.2 t=20 f=3 fire=4 + wave a=15 @8
Quake, slide and flood|quake m=7.2 t=16 f=2 + slide k=rock v=8 r=30 n=2 @5 + flood src=hill q=2.6 burst=12 t=28 @13
Hurricane tornado outbreak|storm v=56 r=1 s=5 eye=1 rot=.5 t=54 + tor r=9 v=62 h=360 n=5 gap=230 t=28 rain=1 @8
Hurricane and high tide|storm v=60 r=1 s=10 eye=1 rot=.5 t=58 fl=.5
Eruption and tsunami|volc p=1 H=820 b=14 blast=36 ash=.8 l=6 t=40 + wave a=20 @7
Eruption in a hurricane|storm v=48 r=1 s=4 t=50 fl=.4 + volc p=1 H=640 b=12 lava=1 ash=.6 l=8 t=42 @5
Eruption and blizzard|storm sn=1 v=30 cold=.6 fog=5 t=44 + volc b=14 lava=1.2 p=1 H=620 ash=.5 l=4 t=38 @5
Quake under the volcano|quake m=7.4 t=18 f=4 + volc b=16 lava=1.4 p=1 H=720 ash=.6 l=4 blast=20 t=38 @9
Fire, then flood, then mud|fire n=16 rad=200 k=2.4 t=22 + flood src=rain q=2 t=30 @20 + slide k=mud v=6 r=26 n=3 feed=.8 @26
Drought, dust and fire|temp dry=1.2 crack=3 t=50 + storm du=.8 v=26 d=0 fog=5 t=26 @8 + fire n=12 rad=260 k=2.2 sp=1.6 t=50 @18
Heat wave and blackout|temp dry=1 haze=1.4 out=1 fire=2 t=50 + solar out=1.2 sp=6 t=44
Heat dome to derecho|temp dry=.9 haze=1 t=22 + storm v=54 r=.9 l=3 gr=1 t=24 ramp=2 @18
Tornado through a wildfire|fire n=18 rad=120 k=2.2 t=50 + tor r=18 v=72 t=30 @9
Fire tornado outbreak|fire n=24 rad=230 k=2.6 t=54 + tor r=11 v=66 h=300 c=fire n=6 gap=120 sky=.3 t=32 @8
Hail, lightning and tornado|hail d=7 n=90 t=30 + ltn n=4 r=300 t=30 + tor r=24 v=80 t=26 @9
Tsunami and volcano|wave a=16 + volc p=1 H=700 b=16 lava=1.3 ash=.6 l=3 t=42 @8
Back-to-back hurricanes|storm v=50 r=1 s=4 eye=1 rot=.5 t=30 + storm v=64 r=1 s=7 eye=1 rot=.5 t=34 @27
Asteroid and tsunami|met d=22 ang=55 + wave a=24 w=80 @7
Asteroid and supervolcano|met d=20 ang=60 + volc p=1 H=1150 w=80 b=24 ash=1 l=10 py=6 blast=48 t=48 @8
Solar storm in a blizzard|storm sn=1 v=28 cold=.7 fog=6 t=44 + solar au=1.6 out=1.4 sp=7 t=44
Ice storm and quake|storm r=.7 cold=1 v=14 t=36 + quake m=6.9 t=16 f=2 @10
Sinkholes in a flood|flood src=rain q=2.4 t=36 + sink r=24 d=18 n=7 rad=180 wet=1 gap=2 @8
Gas leak and lightning|gas c=white t=36 fl=2.6 + ltn n=1.4 r=220 t=30 @7
Landslide megatsunami|slide k=rock peak=1 n=4 v=18 r=48 + wave a=38 w=70 n=2 dir=.9 @8
Wildfire and locusts|swarm k=locust n=30 t=44 eat=2 + fire n=12 rad=240 k=2 sp=1.4 t=50 @12
Four seasons of ruin|storm r=1 v=22 fl=.7 t=18 + temp dry=1.2 haze=1 fire=3 t=18 @17 + storm v=50 d=.4 gust=1 t=16 @33 + storm sn=1 v=28 cold=.8 fog=7 t=24 @48
Ring of fire awakens|quake m=8 t=20 f=4 + volc p=1 H=760 b=16 lava=1.5 ash=.7 l=4 t=46 @6 + volc vent=1 cone=20 b=10 lava=1 p=.8 H=360 ash=.4 t=40 @10 + wave a=16 @14
Perfect storm|storm v=66 r=1 s=8 l=2 fl=.6 t=56 + wave a=12 w=24 n=6 @8 + tor r=16 v=70 c=water n=3 gap=130 t=30 rain=1 @14
Caldera swallows the sea|sink r=110 d=60 s=9 + quake m=7.8 t=18 f=4 + wave a=26 tr=1 @10 + geyser h=120 n=4 blast=24 r=24 t=20 @12
Supervolcano winter|volc p=1 H=1200 w=90 b=24 ash=1 l=10 py=7 blast=54 t=44 + temp fr=1 sn=1 cov=1 t=50 @26
Sky on fire|met d=2.4 n=80 rad=460 gap=.3 + fire n=30 rad=440 k=2.6 sp=3 w=18 t=60 @6 + solar tint=1.4/.7/.45 au=1 out=1 t=44
Great dying|volc vent=1 lava=2.6 ln=5 ls=1.4 jet=3 p=.9 H=520 ash=.6 t=54 + gas c=yellow haze=1 t=50 kill=3 @5 + temp dry=1.3 haze=2 fire=3 t=50 @10 + bloom c=black t=50
Total force majeure|quake m=8.8 t=24 f=6 a=3 + wave a=22 @8 + volc p=1 H=900 b=20 lava=1.6 ash=.7 l=8 py=3 t=50 @12 + storm v=62 r=1 s=5 l=2 t=44 @18 + tor r=26 v=86 n=3 gap=170 t=30 @24 + met d=16 ang=55 @42
`],
['end', 'Extinction events', `
Chicxulub asteroid|met d=42 ang=60 v=240 reach=7 fire=3 + wall c=fire v=150 H=640 dmg=170 burn=1 @5 + wave? a=62 w=105 n=2 @8 + storm as=1 d=1 fog=6 v=18 t=46 @15
Moonfall|orb k=moon r=36 r0=3 el=19 t=46 tide=6 q=.5 g=24 tear=.5 crash=1 + quake m=8.4 t=20 f=5 @22
The Moon breaks apart|orb k=broken r=17 r0=12 el=23 t=62 + met d=5 n=60 rad=480 gap=.7 ang=52 @6 + met d=16 n=3 rad=240 gap=10 @16 + storm as=.7 d=.5 v=14 t=24 @40
Two planets collide|orb k=planet r=54 r0=5 el=17 t=48 q=.9 g=36 hot=1 tear=1.4 crash=1 + rift w=24 d=40 lava=1 n=2 @26
Theia comes back|orb k=rock c=red r=40 r0=4 el=20 t=44 q=.7 g=28 hot=.8 tear=2 crash=1 tint=1.5/.75/.5 + met d=6 n=24 rad=420 gap=1 @16
Late heavy bombardment|met d=8 n=70 rad=520 gap=.55 + met d=20 n=4 rad=300 gap=9 @6 + fire n=30 rad=520 k=2.4 t=50 @6 + storm as=.8 d=.8 fog=4 v=14 t=40 @14
Planet-killer asteroid|orb k=rock r=26 r0=.5 el=23 t=26 crash=1 + rift w=20 d=34 lava=1 n=3 t=34 @26 + wall c=ash v=130 H=880 dmg=120 @30
Impact the size of a county|met d=50 ang=72 v=220 reach=8 fire=2 + sink r=170 d=46 s=9 soft=1 @3 + rift w=16 d=28 n=3 lava=1 open=9 @5
Comet storm from the Oort cloud|orb k=comet r=1.5 el=23 t=64 + met k=ice burn=1 d=10 n=28 rad=480 gap=1.6 @5
Comet from another star|orb k=comet c=green r=2.8 r0=.4 el=24 t=20 + met k=ice burn=1 green=1 d=42 v=380 e=5 ang=35 reach=7 @16 + wall c=plasma v=190 H=560 dmg=150 burn=.6 @20
Rain of molten glass|met d=.9 n=230 rad=500 gap=.09 v=150 + temp dry=1.2 haze=.5 fire=6 t=44 + fire n=40 rad=560 k=2.6 t=44 @8
Ejecta curtain|solar flash=.8 t=12 + wall c=ash v=110 H=880 dmg=200 @2 + met d=2.4 n=80 rad=460 gap=.2 @12
Impact on the far side of the world|quake m=9.5 t=24 f=7 a=3 + rift lava=1.2 w=17 d=28 n=2 @7 + geyser h=70 fl=1 n=9 rad=260 t=30 @11
Iron heart of a dead planet|met k=iron d=30 ang=82 v=360 e=4.8 reach=8 fire=1 + quake m=9 t=20 f=5 @2 + wall c=light v=260 H=420 dmg=140 burn=.4 @3
Two planet-killers, one night|storm d=.2 v=6 t=30 + met d=34 ang=55 reach=6 fire=2 @2 + met d=40 ang=66 reach=7 fire=2 dx=-240 dz=-60 @7
Rings fall on the Earth|orb k=ring c=gold r=9 r0=8 el=24 t=54 + met d=3 n=170 rad=520 gap=.2 ang=16 @4
Moonlet skims the ground|orb k=rock r=9 r0=1 el=9 t=14 + met d=28 ang=9 v=300 e=4 reach=7 @11 + wall c=fire v=230 H=420 dmg=170 burn=1 @14
Sky-wide firestorm|met d=2 n=140 rad=540 gap=.2 + solar tint=1.7/.7/.35 t=60 + fire n=60 rad=560 k=3 sp=3 w=18 dry=.8 whirl=2 t=60 @4
Asteroid family arrives|orb k=rock r=5 r0=.6 el=24 t=26 + met d=14 n=9 rad=430 gap=2.4 ang=55 @6 + met d=30 ang=62 reach=6 fire=2 @28
Impact winter without end|met d=36 ang=60 fire=2 reach=6 + storm as=1 d=1 fog=5 v=12 t=70 @6 + solar night=.7 t=70 @8 + temp fr=1 sn=.7 cov=1 t=56 @22
Hypernova|orb k=star c=blue r=2.2 r0=.1 el=24 t=54 + solar flash=1 burn=60 au=2.4 out=1.4 sp=9 tint=.75/.88/1.5 t=54 + temp dry=.9 fire=5 t=46 @5
Gamma-ray burst at close range|solar flash=1 burn=90 au=1.6 out=1.5 sp=12 kill=2 tint=1.4/1.05/.6 t=48 + wall c=light v=300 H=700 dmg=70 burn=1 from=1200 @.4
Magnetar flare|orb k=star c=violet r=.8 r0=.1 el=24 t=44 + solar flash=1 au=3 out=1.5 sp=18 tint=1.05/.7/1.5 t=44 + ltn n=9 r=460 rain=0 d=.1 t=30 @4
Kilonova next door|orb k=star c=gold r=3 r0=.2 el=23 t=56 + solar flash=1 burn=20 au=1.4 out=1.2 tint=1.3/1.1/.65 t=56 + met k=iron d=1.5 n=110 rad=500 gap=.3 @12
White dwarf detonates|orb k=star c=ice r=4 r0=.2 el=23 t=50 + solar flash=1 burn=40 out=1.3 au=1.2 tint=1/1.05/1.3 t=50 + wall c=plasma v=210 H=760 dmg=170 burn=.8 @12
Black hole passes the Earth|orb k=hole r=11 r0=2 el=22 t=58 pass=1 g=58 q=.6 tide=7 + quake m=8.3 t=20 f=4 @24
Black hole eats the Sun|orb k=hole c=red r=8 r0=1.5 el=24 t=70 + solar night=1 au=.8 t=56 @14 + temp fr=1.1 sn=.5 cov=.2 t=42 @28
Black hole swallows the Earth|orb k=hole r=30 r0=2 el=23 t=50 g=120 q=1 tide=9 tear=.3 + rift w=26 d=46 lava=1 n=3 @20 + solar night=.9 t=22 @28
A black hole the size of an atom|met d=2 v=560 ang=84 e=9 reach=9 + rift w=13 d=52 n=4 lava=1 open=7 @1 + quake m=9.2 t=22 f=6 @1
Rogue planet flies by|orb k=planet c=ice r=27 el=21 pass=1 tide=8 q=.55 g=12 t=56 + temp fr=.6 sn=.3 cov=.2 t=44 @8 + quake m=8.2 t=18 f=4 @22
Gas giant drifts in|orb k=gas r=38 r0=8 el=16 t=62 tide=8 q=.5 g=16 + storm v=44 d=.2 gust=1 t=34 @24
Ringed giant passes too close|orb k=ring r=13 r0=3 el=23 pass=1 t=58 tide=7 q=.45 g=10 + met k=ice burn=1 d=4 n=50 rad=500 gap=.7 ang=24 @12
Red dwarf comes calling|orb k=star c=red r=11 r0=2 el=24 pass=1 t=58 tint=1.75/.5/.28 + temp dry=1.5 fire=8 haze=.6 t=52 @4 + solar au=2 out=1.3 sp=8 t=44 @8
Neutron star flyby|orb k=star c=blue r=1 r0=.3 el=23 pass=1 t=46 g=78 q=.95 tide=9 + rift w=16 d=30 n=2 lava=1 @16 + solar au=3 out=1.5 sp=14 tint=.8/.9/1.4 t=40
Quasar wakes at the galaxy's heart|orb k=hole c=blue r=4 r0=.6 el=24 t=60 + solar flash=.8 burn=24 au=2.6 out=1.2 kill=1 tint=.8/.95/1.45 t=60
Dark cloud swallows the Sun|solar night=1 t=72 + temp fr=1 sn=.4 cov=.2 t=58 @14
Cosmic-ray storm|solar au=3.4 sp=22 out=1.3 kill=1 tint=.95/.72/1.4 t=52 + ltn n=13 r=470 rain=0 d=.15 t=44 @3
Vacuum decay|solar night=.5 t=26 + wall c=void v=120 H=900 dmg=1200 push=6 @3
Supernova shock wave|solar flash=1 au=2 out=1.4 tint=.8/.9/1.4 t=40 + wall c=plasma v=170 H=880 dmg=260 burn=1 @5
A second Sun arrives|orb k=star c=gold r=8 r0=1 el=23 t=62 + temp dry=1.6 fire=9 boil=1 low=5 t=58 @4
Interstellar dust falls|storm as=.9 d=.9 fog=8 v=8 t=64 + solar night=.45 au=.8 t=64 + met d=.8 n=70 rad=480 gap=.7 @4
Wandering moon grazes the air|orb k=moon c=gold r=32 r0=3 el=15 pass=1 t=44 g=20 q=.5 tide=6 hot=.5 + wall c=fire v=170 H=700 dmg=130 burn=.8 @18
Red giant Sun|orb k=star c=red r=30 r0=3 el=24 t=66 tint=1.8/.55/.26 + temp dry=1.9 boil=1.6 low=8 fire=13 haze=.4 t=64 + fire n=30 rad=560 k=3 sp=2 t=50 @14
The Sun goes out|solar night=1 au=.15 t=76 + temp fr=1.2 sn=.8 cov=.2 t=62 @13
Solar micronova|solar flash=1 burn=30 out=1.5 sp=12 au=3 tint=1.5/1.15/.7 t=44 + wall c=plasma v=200 H=720 dmg=180 burn=1 @4
Sterilizing superflare|solar flash=1 burn=90 out=1.5 sp=14 au=3.4 kill=2 tint=1.3/1.2/.9 t=50 + temp dry=1.4 fire=10 t=44 @2
The Sun sheds its shell|solar tint=.55/1.35/1.2 au=4.5 out=1.2 flash=.4 vac=.35 t=64 + storm v=50 d=.05 gust=1 t=44 @6
The air is stripped away|solar vac=1 au=.6 kill=2 t=70 + storm v=66 d=0 gust=1 t=16 + temp fr=1.1 t=48 @18
Earth's magnetic field collapses|solar au=4.4 out=1.5 sp=18 flash=.2 kill=1.4 tint=1.1/.7/1.3 t=60 + ltn n=5 r=460 rain=0 d=.1 t=40 @8
Runaway sunlight|temp dry=2 fire=15 haze=.3 boil=.6 low=3 t=60 + solar flash=.5 tint=1.5/1.38/1.15 kill=2 t=60
Solar prominence sweeps the Earth|solar flash=.6 au=2 out=1.3 tint=1.7/.75/.4 t=46 + wall c=fire v=90 H=900 dmg=190 burn=1 @4 + wall c=fire v=130 H=760 dmg=120 burn=1 ang=1.1 @28
Siberian Traps|volc vent=1 lava=3 ln=6 ls=1.5 jet=4 p=1 H=700 ash=.6 t=62 + rift w=15 d=13 lava=1.3 n=3 t=58 @4 + gas c=yellow haze=.7 kill=3 t=46 @10
Deccan Traps|volc vent=1 lava=2.6 ln=5 ls=1.4 jet=3 p=.9 H=560 ash=.5 t=60 + volc vent=1 lava=2 ln=4 jet=3 p=.8 H=420 ash=.4 dx=-240 dz=90 t=52 @5 + fire n=20 rad=360 k=2.2 t=50 @10
Yellowstone-class eruption|sink r=130 d=-18 s=5 soft=1 up=1 + quake m=7.8 t=16 f=4 + volc vent=1 p=1 H=1200 w=90 b=26 bs=1.6 blast=60 py=9 ash=1 l=10 t=52 @7 + sink r=150 d=56 s=9 @24
Toba-class eruption|volc? p=1 H=1200 w=90 b=20 ash=1 l=14 py=10 blast=54 t=56 + volc vent=1 p=1 H=1100 w=60 b=18 blast=46 ash=1 l=8 py=6 t=50 @8 + temp fr=.9 sn=.4 cov=1 t=40 @36
Verneshot|quake m=7.2 t=9 f=3 + geyser h=170 blast=54 r=44 fl=1 t=20 @6 + met d=9 n=16 rad=420 gap=.8 ang=74 @14
Every supervolcano at once|volc vent=1 p=1 H=1100 w=70 b=22 blast=48 ash=1 l=8 py=6 dx=-260 dz=-120 t=54 + volc vent=1 p=1 H=1200 w=80 b=22 blast=52 ash=1 l=8 py=6 dx=170 dz=60 t=50 @7 + rift w=16 d=22 n=3 lava=1.4 @14
Crust rupture|quake m=9.4 t=26 f=5 a=2 + rift w=30 d=54 lava=1.2 n=3 @3
The continent splits in two|quake m=8.8 t=30 f=2 + rift w=74 d=58 len=1700 open=24 lava=.8 t=60 @2
Mantle plume breaks through|sink r=180 d=-30 s=9 soft=1 up=1 + quake m=7 t=14 + volc vent=1 cone=44 lava=3.2 ln=7 jet=5 b=14 p=1 H=640 ash=.4 t=56 @10
Magma ocean|rift w=26 d=20 n=5 lava=1.6 open=18 t=66 + volc vent=1 lava=4 ln=8 ls=1.8 jet=4 p=.4 H=260 t=60 @3 + temp dry=1.7 fire=9 t=56 @8 + solar tint=1.75/.55/.28 t=62 @4
Kimberlite barrage|geyser h=130 n=10 blast=20 rad=280 r=16 t=30 + met d=3 n=60 rad=440 gap=.35 ang=76 @4 + geyser h=150 n=6 blast=26 rad=330 r=18 t=24 @12
Endless ash|storm as=1 d=1 fog=8 v=8 t=80 + solar night=.6 t=80 + ltn n=3 r=460 rain=0 d=1 t=60 @6
Sulfur sky|gas c=yellow haze=.45 kill=4 t=60 + storm r=1 acid=3 v=14 d=.7 fog=3 t=50 @8 + gas c=yellow haze=.4 kill=4 dx=-280 dz=60 t=50 @4
Eruptions from pole to pole|volc? p=1 H=900 b=16 lava=1.6 ash=.8 l=6 t=56 + volc vent=1 p=1 H=760 b=14 lava=1.4 ash=.8 l=5 dx=-220 dz=140 t=52 @5 + volc vent=1 p=1 H=700 b=14 lava=1.4 ash=.8 l=5 dx=230 dz=-90 t=48 @10
The plates turn over|quake m=9.9 t=44 f=8 a=4 + sink r=70 d=-20 n=5 rad=300 gap=3 up=1 soft=1 @4 + sink r=64 d=26 n=6 rad=320 gap=2.6 soft=1 @8 + rift w=18 d=30 n=2 lava=1 @16
Runaway greenhouse|temp dry=1.9 haze=.8 boil=1.2 low=6 fire=8 t=70 + solar tint=1.6/1.1/.55 out=.8 t=70
The oceans boil|temp boil=3 low=14 dry=1.3 haze=.4 t=66 + wall c=steam v=60 H=700 dmg=70 @10 + storm r=1 fl=1 v=20 d=.7 fog=5 t=36 @26
Snowball Earth|solar dim=.35 t=80 + storm sn=1 v=24 cold=1.2 fog=4 t=70 + temp fr=1.3 sn=.8 cov=1 t=78 @2 + berg? s=20 n=6 t=50 @16
Flash-frozen world|wall c=ice v=100 H=560 dmg=70 push=10 fog=2.6 + temp fr=1.4 sn=.4 cov=.2 t=56 @10
Clathrate gun|geyser h=64 fl=1 n=14 rad=380 t=44 + gas c=white fl=3 kill=1 t=44 @4 + fire n=26 rad=420 k=2.4 t=50 @8 + bloom? c=milk t=50
Canfield ocean|bloom? c=purple t=64 + gas c=green kill=5 t=54 @3 + gas c=green kill=5 dx=-220 dz=120 t=54 @7 + solar tint=.85/1.2/.7 kill=1 t=60 @4
The sea turns to blood|bloom? c=blood t=66 + storm r=.9 du=.5 du2=1 d=.7 fog=4 v=12 acid=1 t=50 @6 + swarm k=fly n=30 h=.5 v=9 eat=.4 t=46 @10
Million-year rain|storm r=1 fl=2.2 v=16 l=1.2 t=90 + flood src=hill q=3 t=60 @20 + slide? k=mud v=6 r=26 n=3 @34
The flood that covers everything|storm r=1 v=22 fl=1.2 d=1 l=1 t=80 + storm? s=17 v=20 r=1 ramp=12 t=72 @4 + flood src=hill q=7 r=80 burst=30 t=50 @8
All the ice melts at once|storm? s=20 v=6 d=0 ramp=18 t=76 + flood src=hill q=5 burst=20 t=60 wet=.1 @2 + temp dry=.8 t=60
Worldwide dust storm|storm v=46 du=1 du2=1 d=.4 fog=8 dry=.8 t=72 + solar dim=.4 t=70 @8 + tor r=9 v=44 h=300 c=dust n=5 gap=200 sky=0 t=40 @18
Hypercane swarm|storm v=104 r=1 s=13 eye=1 rot=.6 t=40 fl=.7 l=3 d=1 + storm v=112 r=1 s=15 eye=1 rot=-.6 t=42 fl=.7 l=3 d=1 @34
Hundred-year hurricane season|storm v=84 r=1 d=1 fl=.6 l=2 rot=.8 t=80 + tor r=16 v=76 n=5 gap=230 rain=1 t=40 @12
The ozone layer is gone|solar tint=1.12/.95/1.4 kill=3 au=.6 t=66 + temp dry=1.4 crack=2 fire=3 t=64
Acid rain without end|storm r=1 acid=4 d=.9 fog=4 v=12 fl=.5 t=76 + solar tint=.95/1.15/.6 t=74
End of the Permian|volc vent=1 lava=2.4 ln=5 jet=3 p=.9 H=560 ash=.6 t=70 + gas c=yellow haze=.9 kill=4 t=60 @6 + temp dry=1.5 haze=.5 fire=5 t=58 @12 + bloom? c=purple t=62 @4
End of the Triassic|rift w=40 d=36 lava=1.4 len=1600 open=20 t=66 + volc vent=1 lava=2 ln=4 jet=4 p=.8 H=480 ash=.5 dx=-160 dz=-90 t=56 @8 + storm r=1 acid=2 v=14 d=.7 t=40 @24
Late Devonian suffocation|bloom? c=black t=68 + bloom? c=green t=30 + gas c=brown kill=4 t=56 @6 + storm r=.8 v=10 d=.7 fog=5 t=56 @8
End of the Ordovician|temp fr=1.2 sn=.7 cov=.8 low=9 t=76 + berg? s=16 n=7 t=50 @14 + slide? k=snow v=12 r=50 feed=.7 @20
The great oxidation|solar tint=1.5/.82/.42 t=30 + bloom? c=green t=36 + temp fr=1.2 sn=.8 cov=1 v=16 t=52 @24
The deep ocean turns over|gas c=white kill=6 t=60 + gas c=white kill=6 dx=-260 dz=140 t=60 @2 + geyser h=80 cold=1 n=8 rad=330 r=16 t=30 + bloom? c=milk t=60
The sea drains away|temp low=24 dry=.8 crack=5 t=70 + quake m=8.6 t=24 f=5 @2 + rift w=34 d=50 @6
Supercells circle the Earth|storm v=40 r=1 l=8 ha=9 gr=1 fl=.6 t=70 + tor r=40 v=90 h=380 n=4 gap=200 rain=1 t=44 @8 + hail d=12 n=90 t=30 @20
The wind that never stops|storm v=122 d=.4 gust=1 dry=.3 ramp=9 t=72
Earth stops turning|wall c=dust v=260 H=640 dmg=280 push=60 from=1100 + quake m=9.4 t=26 f=5 + wave? a=60 w=120 n=1 @9 + storm v=96 du=.6 d=.3 ramp=2 t=34 @6
Hothouse heat death|temp dry=2 haze=1 out=1.2 pop=1 fire=6 crack=4 t=74 + solar tint=1.45/1.12/.7 t=72
Locusts without end|swarm k=locust n=95 eat=4 v=20 t=66 + swarm k=locust n=60 eat=4 h=1.8 dx=-240 dz=-120 t=60 @4 + temp dry=.8 t=60
Fungus inherits the Earth|gas c=brown haze=.6 kill=6 t=66 + swarm k=moth n=60 v=5 h=1.4 s=.8 eat=3 t=60 @4 + gas c=brown haze=.6 kill=6 dx=-240 dz=80 t=60 @6
Every forest dies in a week|swarm k=beetle n=70 h=.4 v=11 eat=6 t=50 + temp dry=1.5 t=64 @4 + fire n=50 rad=560 k=3 sp=3 w=20 dry=1 whirl=1 t=50 @24
Five extinctions in a row|temp fr=1.2 sn=.8 t=18 + gas c=brown kill=4 haze=.6 t=18 @14 + volc vent=1 lava=2.6 ln=5 jet=4 p=1 H=640 ash=.6 t=22 @28 + rift w=26 d=36 lava=1 n=2 open=6 t=22 @42 + met d=40 ang=60 reach=7 fire=3 @58
The sky falls|met d=5 n=120 rad=540 gap=.35 + met k=ice burn=1 d=14 n=8 rad=420 gap=4 @4 + ltn n=8 r=460 t=40 + storm d=1 as=.8 v=30 fog=3 t=46 @6 + met d=34 ang=70 reach=6 fire=2 @40
Last day on Earth|orb k=star c=red r=16 r0=3 el=24 t=70 tint=1.7/.6/.3 + quake m=9 t=26 f=6 a=2 @4 + volc vent=1 lava=2.4 ln=5 jet=4 b=16 p=1 H=760 ash=.5 l=5 t=50 @12 + wall c=fire v=110 H=820 dmg=200 burn=1 @40
Twilight of the world|solar night=.55 tint=1.4/.7/.9 au=2 t=78 + orb k=broken r=20 r0=15 el=22 t=78 + storm as=.5 sn=.6 v=14 d=.3 fog=2 cold=.8 t=66 @8
The end of everything|orb k=planet c=red r=50 r0=6 el=18 t=66 q=.8 g=40 hot=1 tear=1.5 crash=1 + quake m=9.9 t=40 f=8 a=3 @6 + volc vent=1 lava=3 ln=6 jet=5 b=20 p=1 H=900 ash=.6 l=8 t=50 @12 + rift w=34 d=52 n=3 lava=1.5 @26 + wall c=fire v=120 H=880 dmg=260 burn=1 @44
`]];

const num = v => v.includes('/') ? v.split('/').map(Number) : isNaN(+v) ? v : +v;
export const CATS = RAW.map(([id, name]) => ({ id, name }));
export const DISASTERS = [];
for (const [cat, , txt] of RAW) for (const line of txt.trim().split('\n')) {
  const [name, rec] = line.split('|');
  const steps = rec.split(' + ').map(s => { const w = s.trim().split(/\s+/), o = { k: w[0], p: {}, at: 0 }; if (o.k.endsWith('?')) { o.k = o.k.slice(0, -1); o.opt = true; } // ? means: only where the place allows it
    for (const q of w.slice(1)) if (q[0] === '@') o.at = +q.slice(1); else { const i = q.indexOf('='); o.p[q.slice(0, i)] = num(q.slice(i + 1)); } return o; });
  DISASTERS.push({ id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), n: DISASTERS.length + 1, name, cat, steps });
}

// ---------- the measurements shown on each card, worked out from the same settings the engine uses ----------
const mph = v => Math.round(v * 2.237 / 5) * 5, ft = m => { const f = m * 3.281; return f < 100 ? Math.round(f) : f < 1000 ? Math.round(f / 10) * 10 : Math.round(f / 50) * 50; };
export const LEVELS = [['Weakened', .55], ['Standard', 1], ['Severe', 1.35], ['Extreme', 1.75]];
export function facts(d, m = 1) {
  const out = []; for (const { k, p } of d.steps) {
    if (k === 'tor') out.push(`${p.n > 1 ? p.n + ' funnels, ' : ''}${mph(p.v * (.6 + .4 * m))} mph winds, ${ft((p.r || 14) * 2 * (.75 + .25 * m))} ft wide`);
    else if (k === 'orb') out.push(`${{ moon: 'The Moon', broken: 'A shattered Moon', rock: 'A dead world', planet: 'A planet', gas: 'A gas giant', ring: 'A ringed giant', star: 'A star', hole: 'A black hole', comet: 'A comet' }[p.k]} ${p.crash ? 'grows in the sky until it lands' : p.pass ? 'fills the sky, then passes' : 'hangs in the sky'}${p.g > 15 ? ', pulling things off the ground' : ''}`);
    else if (k === 'wall') out.push(`A ${ft(p.H || 520).toLocaleString('en-US')} ft wall of ${{ fire: 'fire', ash: 'ash', steam: 'steam', ice: 'freezing air', plasma: 'plasma', void: 'nothing at all', light: 'light', dust: 'dust', gas: 'poison gas' }[p.c || 'fire']} crosses everything`);
    else if (k === 'rift') out.push(`${p.n > 1 ? p.n + ' chasms split' : 'A chasm splits'} the ground${p.lava ? ', filled with lava' : ''}`);
    else if (k === 'quake') out.push(`Magnitude ${Math.min(9.9, p.m + (m - 1) * .9).toFixed(1)}${p.f ? ', ground cracks' : ''}${p.a ? `, ${p.a} aftershock${p.a > 1 ? 's' : ''}` : ''}`);
    else if (k === 'wave') out.push(`${ft(p.a * .8 * (.65 + .35 * m))} ft wave${p.n === 1 ? '' : 's'}`);
    else if (k === 'volc') out.push([p.p > .5 && `ash to ${ft(p.H || 520).toLocaleString('en-US')} ft`, p.lava && 'lava', p.b && 'lava bombs', p.py && 'hot ash flows', p.blast && 'opening blast', p.vent && 'new vent where you click'].filter(Boolean).join(', ') || 'steam and gas');
    else if (k === 'storm') out.push([`${mph((p.v || 8) * (.7 + .3 * m))} mph wind`, p.s && `${ft(p.s * .72 * (.6 + .4 * m))} ft surge`, p.r > .3 && 'rain', p.sn && 'snow', p.du && 'dust', p.as && 'ash', p.eye && 'calm eye'].filter(Boolean).join(', '));
    else if (k === 'burst') out.push(`${mph(p.v * (.7 + .3 * m))} mph blast of falling air`); else if (k === 'fire') out.push(`${Math.max(1, Math.round((p.n || 1) * (.6 + .4 * m)))} starting fire${(p.n || 1) * (.6 + .4 * m) >= 1.5 ? 's' : ''}${p.sp ? ', flying embers' : ''}`);
    else if (k === 'met') out.push(`${p.n > 1 ? Math.round(p.n * (.6 + .4 * m)) + ' pieces up to' : ''} ${ft(p.d * (.7 + .3 * m))} ft across${p.air ? ', bursts in the air' : ''}`.trim());
    else if (k === 'flood') out.push({ river: 'River overflows', lake: 'Lake bursts', rain: 'Rain floods every street', hill: 'Torrent from the hills', point: 'Water breaks out where you click' }[p.src || 'point']);
    else if (k === 'hail') out.push(`${(p.d * m / 2.54).toFixed(1)} in hailstones`); else if (k === 'ltn') out.push(p.ball ? `${p.ball} glowing ball${p.ball > 1 ? 's' : ''}` : p.n < 1 ? 'One big strike' : 'Repeated strikes');
    else if (k === 'sink') out.push(`${p.n > 1 ? p.n + ' areas, ' : ''}ground ${p.d < 0 ? 'rises' : 'drops'} ${ft(Math.abs(p.d) * (.7 + .3 * m))} ft`); else if (k === 'slide') out.push(`${{ rock: 'Rock', mud: 'Mud', snow: 'Snow' }[p.k || 'mud']} pours downhill`); else if (k === 'rock') out.push(p.ice ? 'Falling ice blocks' : p.n === 1 ? 'One huge boulder' : 'Rolling boulders');
    else if (k === 'geyser') out.push(`${p.fl ? 'Flame' : p.mud ? 'Mud' : p.oil ? 'Tar' : 'Water'} jets ${ft((p.h || 40) * (.6 + .4 * m))} ft high`); else if (k === 'gas') out.push('Heavy cloud hugs the ground'); else if (k === 'temp') out.push(p.fr ? 'Deep freeze' : p.boil ? 'The sea boils' : p.low > 12 ? 'The sea drains away' : 'Extreme heat'); else if (k === 'solar') out.push([p.flash && 'blinding flash', p.au && 'aurora', p.out && 'power failure', p.dim && 'darkened Sun', p.night && 'no sunlight', p.vac && 'the air thins to nothing', p.kill && 'deadly radiation'].filter(Boolean).join(', ')); else if (k === 'swarm') out.push(p.eat === 0 ? 'Dense flying swarm' : 'Swarm strips the plants'); else if (k === 'bloom') out.push('The sea changes color'); else if (k === 'berg') out.push(p.n > 1 ? `${p.n} drifting ice masses` : 'One giant iceberg');
  }
  return [...new Set(out.filter(Boolean).map(s => s[0].toUpperCase() + s.slice(1)))];
}
// Whether it needs a spot on the map, or covers the whole island
export const aimed = d => d.steps.some(s => ['tor', 'quake', 'burst', 'fire', 'met', 'hail', 'ltn', 'sink', 'slide', 'rock', 'geyser', 'gas', 'swarm', 'berg', 'rift'].includes(s.k) || s.p.vent || s.p.src === 'point');
