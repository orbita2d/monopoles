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

function downloadAsSVG(fileName) {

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

function downloadAsJPEG(fileName) {

    if (!fileName) {
        fileName = "sketch.jpeg"
    }
    var url = document.getElementById('myCanvas').toDataURL()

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
        } else if (event.key == 'up') {
            downloadAsJPEG('literate-carnival-' + fxhash)
        }
    }
    // <\boilerplate>

    let field = new SumField([]);
    const d = 200 * RESCALE;
    let n_select = fxrand();
    let n_charges = 1;
    if (n_select < 0.1) {
        n_charges = 2;
    } else if (n_select < 0.7) {
        n_charges = 3;
    } else if (n_select < 0.9) {
        n_charges = 4;
    } else {
        n_charges = 5;
    }
    let monopoles = []
    for (let i = 0; i < n_charges; i++) {
        let x = -d / 2 + d * i / (n_charges - 1);
        let q = uniform(-1, 1)
        let p0 = new MonopoleField(q, paper.view.bounds.center.add(new paper.Point(x, uniform(-d, d))));
        monopoles.push(p0);
    }
    let exclusion = new paper.Path();
    exclusion.remove();
    for (let i = 0; i < monopoles.length; i++) {
        field.append(monopoles[i]);
        exclusion = exclusion.unite(new paper.Path.Circle(monopoles[i].origin, 6 * RESCALE), { insert: false });

        let thing = new paper.Path.Circle(monopoles[i].origin, 5 * RESCALE)
        thing.strokeColor = 'black';
        thing.strokeWidth = 1.2 * RESCALE
        makeScribble(thing)
    }
    let a = .1 * paper.view.bounds.width;
    let bounds = new paper.Path.Rectangle(-a, -a, paper.view.bounds.width + 2 * a, paper.view.bounds.height + 2 * a)
    let index = bounds.index;
    let parent = bounds.parent;
    bounds.remove();
    bounds = bounds.subtract(exclusion, { insert: false });
    parent.insertChild(index, bounds);

    let b = .02 * paper.view.bounds.width;
    //let drawbounds = new paper.Path.Rectangle(b, b, paper.view.bounds.width - 2 * b, paper.view.bounds.height - 2 * b)
    let drawbounds = new paper.Path.Circle(paper.view.bounds.center, 250 * RESCALE)
    //let drawbounds = new paper.Path.RegularPolygon(paper.view.bounds.center, 3, 250 * RESCALE)

    let group = new paper.Group();
    for (let i = 0; i < monopoles.length; i++) {
        let direction = 1;
        if (monopoles[i].charge < 0) {
            continue;
        }
        let dtheta = 0.1 / Math.sqrt(Math.abs(monopoles[i].charge));
        let origin = monopoles[i].origin;
        for (let theta = 0; theta < 2 * Math.PI; theta += dtheta) {
            const r = 6 * RESCALE;
            let q = new paper.Point(r * Math.cos(theta), r * Math.sin(theta))
            let line = new Flowline(q.add(origin), field);
            line.count = 1000;
            line.alpha = 1 * direction;
            line.fill(bounds)
            line.draw(group, drawbounds);
        }
    }
    let group2 = new paper.Group();
    for (let i = 0; i < monopoles.length; i++) {
        let direction = -1;
        if (monopoles[i].charge > 0) {
            continue;
        }
        let dtheta = 0.1 / Math.sqrt(Math.abs(monopoles[i].charge));
        let origin = monopoles[i].origin;
        for (let theta = 0; theta < 2 * Math.PI; theta += dtheta) {
            const r = 6 * RESCALE;
            let q = new paper.Point(r * Math.cos(theta), r * Math.sin(theta))
            q = q.add(origin);
            let hit = group.hitTest(q, { tolerance: .5 * RESCALE, curves: true });
            if (hit) {
                continue;
            }
            let line = new Flowline(q, field);
            line.count = 1000;
            line.alpha = 1 * direction;
            line.strokeWidth = 1.2;
            line.fill(bounds)
            line.draw(group2, drawbounds);
        }
    }
    let lineroughness = 0.1//polydist(0.05, .4, 2);
    for (let i = 0; i < group.children.length; i++) {
        makeScribble(group.children[i], lineroughness, 8, 0.4, 16);
    }
    for (let i = 0; i < group2.children.length; i++) {
        makeScribble(group2.children[i], lineroughness, 8, 0.4, 16);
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
    let group = new paper.Group();
    let newpath = new paper.Path()
    group.addChild(newpath);
    let cutoff = uniform(0, ends * RESCALE);
    for (let offset = cutoff; offset < path.length - cutoff; offset += 2 * RESCALE) {
        let q = path.getPointAt(offset);
        let n = path.getNormalAt(offset);
        let noise = uniform(-1, 1) * noiselevel * RESCALE;
        let p = q.add(n.multiply(noise));
        newpath.add(p);
        if (fxrand() < skipprob) {
            offset += fxrand() * skipdist * RESCALE;
            newpath.strokeWidth = path.strokeWidth;
            newpath.strokeColor = path.strokeColor;
            newpath = new paper.Path();
            group.addChild(newpath);
            newpath.add(path.getPointAt(offset))
        }
    }
    newpath.strokeWidth = path.strokeWidth;
    newpath.strokeColor = path.strokeColor;
    if (skipprob < 1E-6) {
        newpath.closed = path.closed;
    }

    path.replaceWith(group);
    return group;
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
        return delta.multiply(this.charge / dist ** 3);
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
    fill(bounds) {
        this.segments = [];
        let point = this.init.clone();
        for (let i = 0; i < this.count; i++) {
            let delta = this.field.get(point);
            let dist = Math.sqrt(delta.dot(delta));
            delta = delta.multiply(1 / dist)
            let deltaP = new paper.Point(delta.x, delta.y);
            let multiplier = 1;
            point = point.add(deltaP.multiply(this.alpha * RESCALE * multiplier));
            if (!bounds.contains(point)) {
                let nearestPoint = bounds.getNearestPoint(point);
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
    draw(group, bounds) {
        let path;
        path = new paper.Path()
        path.strokeColor = 'black';
        path.strokeWidth = this.strokeWidth * RESCALE;
        path.remove();
        group.addChild(path);
        let drawing = true;
        for (let i = 0; i < this.segments.length; i++) {
            /**
             * @type {paper.Point}
             */
            let query = this.segments[i];
            if (drawing & bounds.contains(query)) {
                path.add(query);
            } else if (!drawing & bounds.contains(query)) {
                drawing = true;
                path = new paper.Path()
                path.strokeColor = 'black';
                path.strokeWidth = this.strokeWidth * RESCALE;
                path.remove();
                group.addChild(path);
            } else if (drawing) {
                if (fxrand() < .1) {
                    drawing = false;
                } else {
                    path.add(query);
                }
            }
        }
    }
}