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
    field.append(new MonopoleField(1, paper.view.bounds.center));
    for (let theta = 0; theta < 2* Math.PI; theta += 0.1) {
        const r = 20;
        let q = new paper.Point(r*Math.cos(theta), r*Math.sin(theta))
        let line = new Flowline(q.add(paper.view.bounds.center), field);
        line.fill()
        line.draw();
    }
}

/**
 * Take a path, make it scribbly
 * @param {paper.Path} path 
 */
function makeScribble(path, skipprob, skipdist, noiselevel) {
    if (skipprob == undefined) {
        skipprob = 0;
    }
    if (skipdist == undefined) {
        skipdist = 4;
    }
    if (noiselevel == undefined) {
        noiselevel = .4;
    }
    let index = path.index;
    let parent = path.parent
    path.remove();
    let newpath = new paper.Path()
    for (let offset = 0; offset < path.length; offset += 2 * RESCALE) {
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
        return p.subtract(this.origin).multiply(this.charge);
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
        this.alpha = 10;
        this.count = 100;
        this.strokeWidth = 1.0;
        this.segments = [];
        this.fill();
    }
    fill() {
        this.segments = [];
        let point = this.init.clone();
        for (let i = 0; i < this.count; i++) {
            let delta = this.field.get(point);
            let dist = Math.sqrt(delta.dot(delta));
            if (dist < .05) {
                break;
            }
            delta = delta.multiply(1 / dist)
            let deltaP = new paper.Point(delta.x, delta.y);
            point = point.add(deltaP.multiply(this.alpha * RESCALE));
            this.segments.push(point)
        }
    }
    draw() {
        let path;
        path = new paper.Path()
        path.strokeColor = 'black';
        path.strokeWidth = this.strokeWidth * RESCALE;
        for (let i = 0; i < this.segments.length; i++) {
            let query = this.segments[i];
            path.add(query);
        }
        makeScribble(path, 0.1, 2, 0.4);
    }
}