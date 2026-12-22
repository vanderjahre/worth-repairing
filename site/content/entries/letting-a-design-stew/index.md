---
title: "Letting a Design Stew"
date: 2026-12-17
division: amr
---
<figure class="i-lamp i-saw" aria-label="A side-on drawing of a cartoon brain soaking in a bowl of stew, bits of carrot, potato and pea at the top, steam rising around it. Move the mouse over it and the brain bobs and tilts in the stew.">
<canvas></canvas>
<figcaption>the design, stewing</figcaption>
<script src="stew.js"></script>
</figure>

For lumber storage, I would stack spare boards on a rolling furniture dolly. It was easy, but it took up some valuable floor space. The workshop felt crowded. Recently, I've been changing the layout of the shop. I moved some cabinets over a wall-mounted workbench, but this left an empty space where the cabinets didn't span the entire wall. A wall-mounted lumber rack would fill the gap and be a good project.

## As Received

A background shot of Emil's workshop inspired me. If you haven't [watched his videos](https://www.youtube.com/@emilagopian), you should. I enjoy his playful style and his willingness to try (and fail at) new things.

![Emil's lumber rack, the initial inspiration.](emil-shop.jpg "Emil's lumber rack, the initial inspiration. (IMAGE CREDIT: emilagopian)"){size=80%}

The design in the video is simple: all 2x4s. To keep things clear, I'll use three terms to describe the pieces: a vertical **riser**, a horizontal **shelf**, and a diagonal **brace**. The riser and shelf are flat on their faces while the diagonal is on its edge. A single long beam is used as the riser for several vertically aligned brackets. Easy enough, I'll just build that.

## Findings

I was occupied for a few days, and the design floated around in my brain. Emil's solution works, but I'd still like to change it for these reasons:
* The single long riser is useful for minimizing cuts, but the shelf benefits from resting on the top edge of the riser. Otherwise, the weight of the lumber pulls the screws holding the shelf directly out.
* Rectangular sections are more stiff when oriented on edge. This bracket will deflect more under load.
* All parts need to be screwed into end grain or use pocket screws, both of which are structurally weak.

To be clear, there's a real concern about safety here. I need brackets that will take several hundred pounds of lumber. The placement of the lumber rack over the workbench is also a critical concern. I don't want this lumber to come tumbling down while I'm working. And it must last for the next owner of the workshop... I'm not taking them with me if I change workshops.

<figure class="i-row" aria-label="Four lumber-rack brackets drawn side by side, each against a wall. A: Emil's, a long riser flat on the wall, the shelf flat, the brace on edge. B: every board on edge, a short riser under the shelf. C: Emil's with a small block in the corner under the shelf. D: riser and shelf on edge between two triangles of plywood, screwed through.">
<div class="i-row-cells">
<div><canvas></canvas><span>A · Emil's</span></div>
<div><canvas></canvas><span>B · All on edge</span></div>
<div><canvas></canvas><span>C · 1x1 blocking</span></div>
<div><canvas></canvas><span>D · Plywood sides</span></div>
</div>
<figcaption>four ways to build the bracket</figcaption>
<script src="brackets.js"></script>
</figure>

To save on wood and provide the most support, my brackets will have individual risers, so each shelf can sit on top of its own. That solves the first problem.

Turning the wood on its edge solves the second problem, but makes the third problem worse. Additionally, it complicates mounting the entire bracket to the wall because the mounting screws aren't directly reachable. (Fig. 3, B)

To avoid drilling into end grain, I can add a small cut of 1x1 as blocking. This 1x1 piece sits between the riser and shelf and takes the screws. (Fig. 3, C)

But if I'm considering additional components, plywood is a reasonable alternative. It is the queen of building materials, after all. Both the riser and the shelf are on edge and they are sandwiched between a triangular plywood sheet on either side. They're tied together with screws loaded in shear. (Fig. 3, D)

Both designs added parts. I wanted a plain 2x4 build.

I was in the car, and the design came to me: **I'll offset the riser from the shelf and brace**. All 2x4s are on their edge. The riser sits off to the side, and is screwed into the other two by 8 deck screws[^screws] loaded in shear. The offset riser provides easy access to mount the bracket to the wall. There are two pocket screws between the brace and the shelf, but this area should be loaded in compression. There's no worry of these screws pulling out. (Fig. 4)

<figure class="i-row i-final" aria-label="The bracket as built, against a wall. Every 2x4 is on edge. The shelf and the diagonal brace sit side by side; the riser runs up beside them against the wall and is screwed into both through its side, eight screws in red.">
<canvas></canvas>
<figcaption>the bracket as built</figcaption>
<script src="final.js"></script>
</figure>

Is it the best design? No. The offset design will mean the brackets want to twist under load. But it's easy to assemble and mount.

## Work Performed

The build took about two afternoons. I cut 18 pieces to length[^cuts], from four eight-foot 2x4s. I drilled clearance holes for HeadLOK structural screws, and angled counterbores for the deck screws. One mistake: my drill, with a hex adapter on the Torx bit, didn't fit in the counterbore. So I needed to buy a dedicated T25 screwdriver to reach. No problem, I'll use it in the future.

A couple of cuts to clean up the sharp edges, and the brackets were ready to mount. Each riser went up with HeadLOKs into a stud, aligned using a straight board and bubble level.

![The finished rack: six brackets on the wall.](lumber-rack.jpg "The finished rack: six brackets on the wall."){size=80%}

The furniture dolly's gone and the floor space is back. As for strength: I can hang my full body weight from a single bracket, and it doesn't flex or twist. Any board will rest on three brackets, so that's a large safety factor.

There's a benefit to letting a design stew. **But you can let a design stew for too long.** There's real risk of engineering a shelf bracket forever. Like [gear fear](/entries/gear-fear-and-sharp-chisels/), it feels like caution but keeps you from actually doing the work. A few days of stewing and two afternoons of building seems like the right ratio for a structural bracket.

One thing I'll say for sure... Emil would have just built it and moved on to more interesting things!


[^screws]: Deck screws might seem like an odd choice. They're specifically not rated for structural loads. Their use is because I have a box of 500 pieces and they self-tap wood really nicely. I built my whole workbench with them, and the hang test says they're fine here.

[^cuts]: Based on the [previous entry](/entries/forcing-a-dull-blade/), you may think I cut these with my newly fixed miter saw. However, I was careless in my workshop cleaning and threw out the specialty arbor bolt. Look forward to another entry in the future...
