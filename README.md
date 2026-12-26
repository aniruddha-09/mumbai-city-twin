# Mumbai City Twin

**Live: [mumbai-city-twin.vercel.app](https://mumbai-city-twin.vercel.app)**

A game in a live 3D Mumbai where 30,000 simulated people commute. Live ten days up to visarjan, fight a gang war, find a missing friend on the cameras, or just get to work on time. Or leave the games and break the city itself: shut a station, flood a road, and see which areas get stuck.

![The title screen: a comic poster of Mumbai](docs/title.jpg)

![Choosing a mission, with Gang war open](docs/missions.jpg)

![Eight flooded places in the morning rush. Violet vehicles changed route and red ones are stuck.](docs/cloudburst.jpg)

## Ten days to visarjan

One story that joins all the games. Ganpati has come, and in ten days everyone takes Bappa to the sea. Every morning and every evening there is one choice, and nothing can be done twice.

![Bappa on the way into the sea at Aksa beach, with everybody who came](docs/visarjan.jpg)

- **People remember.** Rishiraj comes to your fights if you were at college. Skip the office and Boss comes for you. Leave the dogs alone for too long and they will not help you search.
- **Leaders remember too.** After a fight, invite the leader to the visarjan or make them say sorry in front of everyone. The angry ones attack your areas, and one of them takes Krish.
- **The city gets in the way.** On rainy days the low roads are under water, on others the trains break down, and you may have to ride through it to a fight. Come late, and there are more of them.
- **Your areas help you.** People there never lie to you in the search for Krish, and the cameras work.
- **The last day.** Everyone you helped walks with Bappa, in their own colour. Everyone who is still angry comes to the beach to stop it. There are seven endings, and every new story has other weather and other enemies.

The rules are in [`src/game/saga.ts`](src/game/saga.ts) without any drawing. The tests play more than a thousand whole stories to check that none gets stuck and that every ending can happen.

## Undercover and One crore

Two stories in chapters, in Hindi and Marathi as friends really talk, with English below and a voice for every line.

- **Undercover.** Inspector Jadhav gives you a choice: the lock-up, or Raka's gang. By day you do the gang's jobs, by night you report under the flyover, and both have to trust you. Somebody else in the gang talks to the police too, and it is a different person in every new story.
- **One crore.** Vedant finds a bag in a rickshaw. Krish wants a DJ set, Anand wants the police, Vedant has a loan nobody knows about, and Jugaad wants the bag back. The friend you listen to least is the one who disappears with it.
- **What you do.** Follow somebody without being noticed, run from people on foot, ride with somebody behind you, talk your way out, and fight at the end. A chapter that goes wrong costs trust and is played again. Five endings each.
- **Everything is solid.** Nobody walks through buses, autos, cars, standing trains, stalls or people. Drivers have something to say about it.
- **Sound.** Horns, engines, rain, trains and dhol are made in the browser. The voices are 488 small files, made with `scripts/voices.py`.

## Ani's Life

The free roleplay, without missions. Ani's Villa is a house of two floors next to the society in Goregaon, with a pool, two guards, Mummy and two dogs. The day is yours: drive, meet people, go on dates, play.

![The gate of Ani's Villa, with the garage behind it](docs/bungalow.jpg)

- **Take anyone along.** Stand next to anybody and say "Come with me", or call them from the phone: Bot, Mummy, the guards, seven friends from Goregaon, five from college and everyone at the club. Up to four walk, ride and play with you.
- **Ani's Beach.** A private beach near Goregaon with a big red heart of roses, dolphins in the sea and a cafe on the sand. Eat by the water, and take a photo at the heart.
- **Ani's Waterpark.** Three big slides you really go down, into the pool. A wave pool, a tube race, water volleyball, a balloon fight and a rain dance. And a food court.
- **Dates with Bot.** At the beach, the waterpark or any of the cafes, with flowers and gifts from the shops.
- **The big question.** At 100 hearts you can buy a ring, plan it in secret with Mummy and Krish, and ask Bot at the heart at sunset. Then comes the wedding: you ride there on the Bullet, dance in your own baraat, walk seven rounds round the fire and stand for the family photo. Nothing of it has to be done.
- **Ani's Club.** A swimming race over two lengths, table tennis, badminton, carrom with real collisions, a dance floor on the beat, and a kitchen with eight cuisines. **Ani's Gym** has a bench, dumbbells and a treadmill.
- **The garage.** A black SUV, an orange supercar, a Bullet, a racing bike and an off-road bike. Each has its own speed, grip and sound. Any of them can come along on a mission.
- **Songs while you drive.** Five Hindi songs, written for this game in the style of film songs and made with [`scripts/songs.py`](scripts/songs.py). Players can add songs from their own device, which stay there.
- **Memes.** Now and then, when you bump into something, miss a train or win. More of them hang over the big roads. The pictures are drawn for this game. Players can add their own, which never leave their device.
- **The phone.** Press P for places, people, the diary, songs and memes. Hearts, money and the diary are kept in the browser for the next day.
- **BEST Colony and around.** The colony with its shops, Vasu's Sandwich, Tatu's, Sai Kripa, Prabodhan, Filmistan and the Ayyappa temple. They are drawn after what is public about them and are not copies of the buildings.

![A date at Ani's Beach](docs/beach.jpg)

![Down the big slide at Ani's Waterpark](docs/waterpark.jpg)

The rules are in [`src/game/house.ts`](src/game/house.ts) and [`src/game/roam.ts`](src/game/roam.ts). The places are in [`src/data/goregaon.ts`](src/data/goregaon.ts) and the sports in [`src/game/sports.ts`](src/game/sports.ts). The tests walk up the stairs, drive with all five vehicles, reach every place, ride every slide, win and lose every game, ask every person along and take Bot on a date.

![A swimming race in Ani's Club](docs/club.jpg)

![Seven rounds round the fire at the wedding](docs/wedding.jpg)

## Play with real friends

In Ani's Life, open the phone, choose Friends, open a room and send the link. Up to 7 friends join your Mumbai as themselves, with their own name and colour.

![A real friend in the same Mumbai](docs/friends.jpg)

- Walk and drive in the same city, go to a friend with one press, sit in their car, and write to each other.
- Throw water balloons at each other. The one who is hit decides that it was a hit, so both always agree.
- Ask a friend for a race: three slides, the waves, the rain dance or the dance floor. Both start with the same dice and the better score wins.

The browsers talk straight to each other over WebRTC, with [PeerJS](https://peerjs.com). A public PeerJS server introduces them. The one who opened the room passes on what the others say and puts the right sender on it, and the room closes when they leave. Each player sends their place ten times a second, and the others are drawn smoothly in between.

[`src/game/together.ts`](src/game/together.ts) has the rules, with no network in them, so the tests can let several players meet in one process. Every message is checked before it is used. [`src/ui/room.ts`](src/ui/room.ts) has the connection.

What it does not do: every player has their own traffic and crowd, and there is no protection against a friend who cheats. Players in a room can see each other's internet address. Some company and college networks block such connections.

![A date in a cafe](docs/date.jpg)

## The game: reach work on time

Pick **Reach work on time** and you are one person on the street. It is 8:30 am, you have ₹200 and an office to reach.

![Inside a packed local](docs/game.jpg)

![An auto on the flyover over the railway in Goregaon](docs/flyover.jpg)

- **Get to the station** on foot, by auto or by bus. The yellow dots show the way, and lead round a road once you have seen that it is blocked.
- **Push into the train.** The fuller it is, the harder it gets. Inside, the coach is packed too: push through to the door before your station, or the train takes you on to the next one.
- **Pick a day.** On a normal day there is a fight on your road. On a bad day your train also breaks down, and you can wait or climb down and walk. On a rainy day the roads are flooded.
- **Choose any home and any workplace.** You get one to three stars for time and money left, or a half day if you are late.

Walk with the arrow keys or WASD, or with the stick on a phone. The view can be from behind or through the person's eyes.

### My life

**One day of my life** has seven days to pick from:

![Cutting chai on the Malad back road with Krish, Anand and Vedant](docs/chai.jpg)

- **College day.** From home in Virar to VCET in Vasai by train, then into the college: past the statue, up one of the two lifts to BE Computer on the second floor, attendance in the NLP lecture of Sridhar Sir, and five exam questions with Rishiraj. After class there is the physics lab with Keshav and the chemistry lab with Ashish, and then a match of cricket outside.
- **Office day.** From Goregaon to Lower Parel, with a fight on the road.
- **Ganpati at home.** The packed evening local from Lower Parel, then down the road in BEST Nagar, Goregaon: past Imperial Heights, the tallest, then Ankur, to my building Siddhivinayak. In the hall on the ground floor, take the modaks to Bappa, light the lamps, clap along to the aarti, and dance with Krish, Anand and Vedant.
- **Nora and Simba.** After work to Ram Mandir, to play fetch with two dogs. Simba does not always give the ball back.
- **Malad back road.** You drive one scooty with Krish on the back, Anand and Vedant follow on the other, and there is chai at the end.
- **The matter.** Some boys are troubling Parth at the Malad back road, so everyone goes: Krish, Anand, Vedant, Neel, Shahbuddin, Prathamesh and Prashil. Fight with a stick or with fruit from the cart. Then the police come and chase the scooty. Reach Siddhivinayak before they catch you and you have won.
- **Revenge night.** The next night Raka brings eighteen boys to Siddhivinayak. Throw water balloons from the terrace while they come down the road, hold the gate with everyone, and then beat Raka.

![The garden of VCET with the founder's statue](docs/college.jpg)

![Batting in the match beside the college](docs/cricket.jpg)

Around 200 students walk, sit and stand about in the college, each with a name of their own. You can:

- **Play cricket.** One over each, batting and bowling, with timing, aim, slower balls, catches and sixes into the building.
- **Talk** to anyone you walk up to.
- **Hit** someone. They hit back, everyone runs over and makes a ring, and Sridhar Sir comes to stop it.
- **Race** the student in red by the porch, two rounds of the garden.

The college is a whole building with four floors, eight rooms on each, two lifts and stairs, and every room can be walked into. The front, the brown tower and the cricket ground follow a photo of the campus. Which class sits in which room is made up, apart from my own floor.

Names, places, questions and what everyone says are in [`src/data/my-life.ts`](src/data/my-life.ts), the rooms and classmates in [`src/data/college.ts`](src/data/college.ts), my road and neighbours in [`src/data/home.ts`](src/data/home.ts), the fight in [`src/data/matter.ts`](src/data/matter.ts), and the gangs in [`src/data/gangs.ts`](src/data/gangs.ts).

## The gang war

Win the matter and Malad is yours. Win the revenge night and the rest of the city opens. The live map then shows all of Mumbai in the colours of twelve gangs, from Virar to Colaba.

![The map of Mumbai in the colours of the gangs](docs/gang-war.jpg)

- **Pick a fight** in any area next to one of yours. Each gang fights in its own way: Bandra is fast, Borivali is hard to knock down, and everyone from Kurla throws. The cart has something local too, like Vasai bananas or vada pav from Dadar.
- **Beat the leader.** Step out of the red ring before the big swing, then hit back while they are out of breath. Three times on the ground and the fight is lost.
- **Put up the flag**, and the area turns yellow on the map.
- **Defend.** After every third area a gang attacks one of yours. Win somewhere else first and it is gone.

The war is saved in the browser. All gangs, leaders and nicknames are made up.

## Finding friend

Krish went out in the evening and did not come back. The game records all of Mumbai from 7 to 11 pm, every person and every train, and hides one kidnapping in it. You have until the first local to find him.

![Krish on a station camera, with a yellow ring around him](docs/missing.jpg)

- **Rewind the city** and watch any of 139 cameras. The crowd and the trains in a video are the ones that were really there.
- **Follow the trail** by train, auto, tempo and car. Send friends to ask around, let the traffic police look for a number, and bring Nora and Simba once.
- **Do not trust everybody.** At the higher levels people are paid to lie, cameras are dead and number plates are full of mud. A video makes a liar talk. The game always says what to do next, and whether Krish is on the video you watch.
- **Name the house and the kidnapper.** Krish calls once, and the sounds behind his voice fit only one house. A wrong house warns them.
- **Get him out** in a fight on their ground.

The route, times, vehicles, liars, house and kidnapper are new every night, and there are five levels. The game plays each night once by itself before showing it, and throws away any that cannot be solved in time.

## What you can do on the map

- **Find your own area.** Search 3,900 local names and 118 stations, from Oshiwara BEST Colony to Hutatma Chowk, and zoom down to the street.
- **Make trouble there.** Start a street fight, an accident, a fire or a morcha, dig up the road, or break down a train. The road is blocked or slowed. The police van, ambulance or fire engine has to drive there through the same traffic before it clears.
- **Visit famous places and colleges.** 24 sights and 32 colleges have their own model, from Wankhede and Siddhivinayak to IIT Bombay and Patkar College. A short tour flies you round the best known ones.
- **Call a crowd.** Start or end a match, let a college out or fill a temple. Hundreds of extra people travel there and back on the same trains and roads as everyone else.
- **Ask for directions.** Compare train and car between any two places. The answer changes while you watch if something shuts on the way.
- **See travel times.** Every road is coloured by how long it takes to reach a place from there.
- **Shut a station, stop a line or flood a road.** Or pick a ready-made situation: a July cloudburst, the Western line stopped, Dadar shut, or the Sea Link shut.
- **See who has to change route.** They turn violet. People who get stuck turn red.
- **See where it hurts.** Areas are ranked by stuck people and compared with a normal day.
- **Follow one person** from their platform to their door, and watch their arrival time slip when you shut something in front of them.
- **Move through the day** on the timeline, from 5 am to midnight. The lights come on in the evening.

![A street fight in Goregaon, with the police arriving](docs/fight.jpg)

![Wankhede Stadium after a match, with the crowd heading home](docs/match.jpg)

![Following one person home at night](docs/night.jpg)

## How it works

Nothing is scripted. Jams come out of simple rules that every person and train follows.

- **People.** Homes follow ward populations from the 2011 census. Jobs are weighted by hand towards known business areas such as BKC, Fort, Lower Parel and Andheri East. Everyone has their own leaving time.
- **Routes.** Roads, buses, platforms and trains form one graph of 7,744 nodes and 28,102 edges. Each of the 149 destinations has its own shortest-path tree, so a person only needs to look up their next step. After a closure all the trees are rebuilt within about three minutes of city time, and that is how news of it spreads.
- **Trains** are real objects with limited space. They keep their distance from each other, turn round at the end of the line, and leave people behind when full. If a train stands still for ten minutes, people climb down and walk.
- **Roads** slow down as they fill up. A fight, fire or morcha shuts the road it is on, and an accident leaves room to squeeze past.
- **Fair comparison.** The same seed gives the same people every time. A full day with nothing shut is recorded in advance and used as the normal day.

The simulation runs in a Web Worker and takes about 2 ms per step. The page only receives positions, and the graphics card moves everyone smoothly between them.

| At 10 am | People stuck |
| --- | --- |
| Normal day | 433 |
| Western line stopped at 8:42 | 927 |
| Cloudburst at 8:42 | 1,601 |

### The game

The game runs inside the same simulation. The trains you ride, how full they are, the queues on the platforms and the jams that hold up your auto all come from it. A breakdown holds the real train, so everyone else on it is stuck too. The people and vehicles you see on the street are only there to fill it, but they follow rules of their own:

- **Vehicles** keep to their lane, keep their distance, stop at red lights and curve round corners.
- **People** keep left on the footpath, walk alone or in pairs, and cross when the road is free.
- **Roads never cross the tracks.** Where a road meets the railway it goes over on a flyover. `scripts/clear-tracks.mjs` moved the junctions that sat too close to the rails, and `scripts/straight-stations.mjs` laid the tracks straight along every platform.

## What is real and what is not

- **Real:** the coast, ward boundaries, suburban rail tracks, local names, bus stops and the hops that buses make between them.
- **Approximate:** metro lines, big roads such as the Sea Link and the expressways, parks and lakes. These were placed by hand. Smaller roads are straight lines between bus stops, moved off the railway where they touched it. The flyovers over the tracks are generated.
- **North of Mira Road:** the tracks, stations and coast up to Virar are real. The streets there are laid out by hand in a grid along the railway, because the bus timetable does not reach them.
- **Made up:** buildings are generated along the roads, taller where the real skyline is taller. People, timings and crowd sizes are simulated.

It is not live data and should not be used to plan a trip.

## Run it

```bash
npm install
npm run dev
```

`npm test` checks the routing against a second algorithm, that everybody gets home at the end of the day, that no train carries more than it can hold, that every kind of trouble plays out and clears, that closures really move people, that a crowd gets there and home again, and that the game can be won. For that, a simple player that follows the dots has to reach work on time on all three kinds of day on seven other trips across the city, and on the four days of My life.

Built with TypeScript, React, Three.js and Vite. There is no server of its own. Only rooms for friends use the public PeerJS server.

<details>
<summary>Rebuild the map</summary>

`scripts/bus-hops.mjs` counts buses between stops, `scripts/build-city.mjs` writes the files in `public/`, and `npm run normal-day` records the normal day again. Each script says at the top which files it needs.

</details>

## Sources

- Suburban tracks: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, ODbL, through [jincy-p-janardhanan/railways](https://github.com/jincy-p-janardhanan/railways)
- Wards, region outline and informal settlements: [DataMeet](https://github.com/datameet/Municipal_Spatial_Data), CC BY-SA 2.5 India
- Bus stops and timetable: [croyla/mumbai-gtfs](https://github.com/croyla/mumbai-gtfs), MIT
- Typeface: Mukta by Ek Type, SIL Open Font License
- Voices: computer voices made with [Piper](https://github.com/OHF-Voice/piper1-gpl) and its Hindi voices pratham and priyamvada (PravalX, data of AI4Bharat). The sound files are [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), see `public/voice/LICENCE.txt`

## Disclaimer

Made for fun only. The gangs, leaders, fights and events are fiction. Real places, colleges, temples and stations appear only to make the city feel like Mumbai; the game is not connected with, or approved by, any of them. All drawings on the title and mission screens were made for this project.
