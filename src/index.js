let RESCALE = 1;

function buildCanvas() {
    const document_width = document.documentElement.clientWidth;
    const document_height = document.documentElement.clientHeight;
    let size = Math.min(document_width, document_height) * 0.95;
    let canvas = document.createElement('canvas');
    canvas.id = "myCanvas";
    canvas.width = size;
    canvas.height = size;
    canvas.style.left = .5 * (document_width - size) + 'px'
    canvas.style.right = .5 * (document_height - size) + 'px'
    RESCALE = size / 600;
    document.body.appendChild(canvas);
    return canvas;
}

var downloadAsSVG = function (fileName) {

    if (!fileName) {
        fileName = "sketch.svg"
    }
    console.log('Exporting SVG, may take a few mins . . .')
    var url = "data:image/svg+xml;utf8," + encodeURIComponent(paper.project.exportSVG({ asString: true, bounds: 'view' }));

    var link = document.createElement("a");
    link.download = fileName;
    link.href = url;
    link.click();
}

window.onload = main;

/**
 * Start here
 */

function main() {
    // <boilerplate>
    let canvas = buildCanvas();
    paper.setup(canvas);
    /**
     * @type {paper.Rectangle}
     */
    document.body.style.background = '#FFFAF5';
    var background = new paper.Path.Rectangle(paper.view.bounds);
    background.fillColor = '#FFFAF5';

    let tool = new paper.Tool();
    tool.onKeyDown = function (event) {
        if (event.key == 'down') {
            downloadAsSVG()
        }
    }
    // <\boilerplate>
    let field = new SumField([]);
    const d = 100*RESCALE;
    let n_charges = 3;
    let monopoles = []
    for (let i = 0; i < n_charges; i++) {
        let x = -d*(n_charges - 1)/2 + d*i;
        let q = uniform(fxrand(), -1, 1)
        let p0 = new MonopoleField(q, paper.view.bounds.center.add(new paper.Point(x, uniform(fxrand(), -d, d))));
        monopoles.push(p0);
    }
    monopoles = [
        new MonopoleField(1, paper.view.bounds.center.add(new paper.Point(100, 0))),
        new MonopoleField(-1, paper.view.bounds.center.add(new paper.Point(-100, 0))),
    ]
    let exclusion = new paper.Path();
    let index = exclusion.index;
    let parent = exclusion.parent;
    exclusion.remove();
    for (let i = 0; i < monopoles.length; i++) {
        field.append(monopoles[i]);
        exclusion = exclusion.unite(new paper.Path.Circle( monopoles[i].origin, 10*RESCALE), {insert: false});
        
        let thing = new paper.Path.Circle( monopoles[i].origin, 10*RESCALE)
        thing.strokeColor = 'black';
        makeScribble(thing)
    }
    parent.insertChild(index, exclusion);

    let group = new paper.Group();
    group.addChild(new paper.Path.Rectangle(paper.view.bounds));
    group.clipped=true;
    for (let i = 0; i < monopoles.length; i++) {
        let direction = 1;
        if (monopoles[i].charge < 0) {
            continue;
        }
        let origin = monopoles[i].origin;
        for (let theta = 0; theta < 2* Math.PI; theta += 0.1) {
            const r = 10*RESCALE;
            let q = new paper.Point(r*Math.cos(theta), r*Math.sin(theta))
            let line = new Flowline(q.add(origin), field);
            line.count = 300;
            line.alpha = 2*direction;
            line.fill(exclusion)
            line.draw(group);
        }
    }
    
    for (let i = 0; i < monopoles.length; i++) {
        let direction = -1;
        if (monopoles[i].charge > 0) {
            continue;
        }
        let origin = monopoles[i].origin;
        for (let theta = 0; theta < 2* Math.PI; theta += 0.1) {
            const r = 10*RESCALE;
            let q = new paper.Point(r*Math.cos(theta), r*Math.sin(theta))
            q= q.add(origin);
            let hit = group.hitTest(q, {tolerance: 1*RESCALE});
            console.log(hit)
            if (hit) {
                continue;
            }
            let line = new Flowline(q, field);
            line.count = 300;
            line.alpha = 2*direction;
            line.fill(exclusion)
            line.draw(group);
        }
    }
}

/**
 * Take a path, make it scribbly
 * @param {paper.Path} path 
 */
function makeScribble(path, skipprob, skipdist, noiselevel, ends) {
    if (skipprob == undefined) {
        skipprob = 0;
    }
    if (skipdist == undefined) {
        skipdist = 4;
    }
    if (noiselevel == undefined) {
        noiselevel = .4;
    }
    if (ends == undefined) {
        ends = 0;
    }
    let index = path.index;
    let parent = path.parent
    path.remove();
    let newpath = new paper.Path()
    let cutoff = uniform(fxrand(), 0, ends * RESCALE);
    for (let offset = cutoff; offset < path.length - cutoff; offset += 2 * RESCALE) {
        let q = path.getPointAt(offset);
        let n = path.getNormalAt(offset);
        let noise = uniform(fxrand(), -1, 1) * noiselevel * RESCALE;
        let p = q.add(n.multiply(noise));
        newpath.add(p);
        if (fxrand() < skipprob) {
            offset += Math.floor(fxrand() * skipdist * RESCALE);
            newpath.strokeWidth = path.strokeWidth;
            newpath.strokeColor = path.strokeColor;
            parent.insertChild(index, newpath);
            newpath = new paper.Path();
        }
    }
    newpath.strokeWidth = path.strokeWidth;
    newpath.strokeColor = path.strokeColor;
    if (skipprob < 1E-6) {
        newpath.closed = path.closed;
    }
    parent.insertChild(index, newpath);
}

/**
 * ABC for 2D vector fields
 */
 class FlowField {
    constructor() { }
    /**
     * 
     * @param {paper.Point} p
     * @returns {paper.Point}
     */
    get(p) { }
}

class SumField extends FlowField {
    /**
     * 
     * @param {FlowField[]} elements 
     */
    constructor(elements) {
        super();
        this.elements = elements;
    }
    /**
     * 
     * @param {paper.Point} p
     * @returns {paper.Point}
     */
    get(p) {
        let v = new paper.Point(0, 0);
        for (let i = 0; i < this.elements.length; i++) {
            v = v.add(this.elements[i].get(p));
        }
        return v;
    }

    /**
     * 
     * @param {FlowField} element 
     */
    append(element) {
        this.elements.push(element);
    }
}

class MonopoleField extends FlowField {
    /**
     * 
     * @param {number} charge 
     * @param {paper.Point} origin
     */
    constructor(charge, origin) {
        super();
        this.charge = charge;
        this.origin = origin;
    }
    /**
     * 
     * @param {paper.Point} p
     * @returns {paper.Point}
     */
    get(p) {
        let delta = p.subtract(this.origin);
        let dist = Math.sqrt(delta.dot(delta));
        return delta.multiply(this.charge / dist**3);
    }
}

/**
 * @property {paper.Point[]} segments
 */
 class Flowline {
    /**
     * 
     * @param {paper.Point} init 
     * @param {FlowField} field 
     */
    constructor(init, field) {
        this.init = init;
        this.field = field;
        this.alpha = 1;
        this.count = 100;
        this.strokeWidth = 1.0;
        this.segments = [];
    }

    /**
     * 
     * @param {paper.Path} exclusion 
     */
    fill(exclusion) {
        this.segments = [];
        let point = this.init.clone();
        for (let i = 0; i < this.count; i++) {
            let delta = this.field.get(point);
            let dist = Math.sqrt(delta.dot(delta));
            delta = delta.multiply(1 / dist)
            let deltaP = new paper.Point(delta.x, delta.y);
            let multiplier = 1;
            if (!point.isInside(paper.view.bounds)) {
                multiplier = 5;
            }
            point = point.add(deltaP.multiply(this.alpha * RESCALE * multiplier));
            if (exclusion.contains(point)) {
                let nearestPoint = exclusion.getNearestPoint(point);
                this.segments.push(nearestPoint)
                return;
            }
            this.segments.push(point)
        }
    }

    /**
     * 
     * @param {paper.Group} group 
     */
    draw(group) {
        let path;
        path = new paper.Path()
        path.strokeColor = 'black';
        path.strokeWidth = this.strokeWidth * RESCALE;
        for (let i = 0; i < this.segments.length; i++) {
            let query = this.segments[i];
            path.add(query);
        }
        path.remove();
        group.addChild(path);
       //makeScribble(path, 0.1, 2, 0.4, 3);
    }
}