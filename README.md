# GAME OVER 3D

Sparatutto 3D che si gioca nel browser. Tu sei l'invasore.

**Gioca:** https://calle76.github.io/game-over-3d/ (computer con tastiera o gamepad, browser con WebGL 2)

| Tasto | Azione |
|---|---|
| I J K L, W A S D o frecce | muovi la navicella |
| Spazio | spara |
| X | sgancia una bomba (solo in quota bassa) |
| Z | cambia quota |
| P / M | pausa / audio |
| R | volumi dei suoni |

Primo livello, Ferrara, con bombe, bersagli a terra, planata su viale Cavour e assalto al castello, palloni di sbarramento e il bombardiere finale. Usa [three.js](https://threejs.org) (licenza MIT, in `lib/LICENZA-three.txt`).

La pianta di Ferrara in `js/pianta.js` viene da [OpenStreetMap](https://www.openstreetmap.org/copyright), © contributori di OpenStreetMap, licenza ODbL.

La campana in `suoni/campana.mp3` è un colpo della seconda campana di San Biagio a Nanno (Trentino), reso più acuto: [registrazione su Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Nanno_-_Mezzogiorno.wav), CC0.

Gli altri suoni in `suoni/` sono montati con registrazioni CC0, tagliate, rallentate e sommate:
- Freesound: [165911](https://freesound.org/s/165911/) di Deganoth, [182429](https://freesound.org/s/182429/) di qubodup, [220062](https://freesound.org/s/220062/) di klangfabrik, [232398](https://freesound.org/s/232398/) di cejordi84, [235968](https://freesound.org/s/235968/) di tommccann, [237375](https://freesound.org/s/237375/) di squareal, [321485](https://freesound.org/s/321485/) di dslrguide, [398283](https://freesound.org/s/398283/) di FlashTrauma, [426021](https://freesound.org/s/426021/) di HoBoTrails, [435700](https://freesound.org/s/435700/) di SamsterBirdies, [446624](https://freesound.org/s/446624/) di IdkMrGarcia, [496836](https://freesound.org/s/496836/) di hinchinbrook, [530075](https://freesound.org/s/530075/) di magnuswaker, [530486](https://freesound.org/s/530486/) di Rickplayer, [587193](https://freesound.org/s/587193/) di derplayer, [587194](https://freesound.org/s/587194/) di derplayer, [592388](https://freesound.org/s/592388/) di magnuswaker, [70888](https://freesound.org/s/70888/) di spukkin, [165394](https://freesound.org/s/165394/) di ShawnyBoy, [151624](https://freesound.org/s/151624/) di qubodup, [210878](https://freesound.org/s/210878/) di Sclolex, [264779](https://freesound.org/s/264779/) di AnthonyChan0, [475806](https://freesound.org/s/475806/) di pluralz, [151858](https://freesound.org/s/151858/) di NHMWretched, [316744](https://freesound.org/s/316744/) di Bird_man, [442773](https://freesound.org/s/442773/) di qubodup, [521377](https://freesound.org/s/521377/) di Jarusca, [623015](https://freesound.org/s/623015/) di Nox_Sound, [877977](https://freesound.org/s/877977/) di Qvantor, [882286](https://freesound.org/s/882286/) di Qvantor.
- [BigSoundBank](https://bigsoundbank.com) di Joseph Sardin: 0148, 0255, 0256, 1022, 1520, 1634, 1800, 2541, 2891-2894, 3115.
- OpenGameArt: [Mechanical Explosion](https://opengameart.org/content/mechanical-explosion), [Chunky Explosion](https://opengameart.org/content/chunky-explosion).

Gli spari della navicella (`sparo-1` … `sparo-5`) sono costruiti da zero, senza registrazioni.
