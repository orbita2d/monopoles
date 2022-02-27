import fxutils from './utils.js';

let RESCALE = 1;

function buildCanvas() {
    const document_width = document.documentElement.clientWidth;
    const document_height = document.documentElement.clientHeight;
    let size = Math.min(document_width, document_height) * 1;
    let canvas = document.createElement('canvas');
    canvas.id = "myCanvas";
    canvas.width = size;
    canvas.height = size;
    canvas.style.left = Math.floor(.5 * (document_width - size)) + 'px'
    canvas.style.right = Math.floor(.5 * (document_height - size)) + 'px'
    RESCALE = size / 600;
    document.body.appendChild(canvas);
    return canvas;
}

function resizeCanvas() {
    const document_width = document.documentElement.clientWidth;
    const document_height = document.documentElement.clientHeight;
    let size = Math.min(document_width, document_height) * 1;
    let canvas = document.getElementById('myCanvas');
    canvas.width = size;
    canvas.height = size;
    canvas.style.left = Math.floor(.5 * (document_width - size)) + 'px'
    canvas.style.right = Math.floor(.5 * (document_height - size)) + 'px'
    RESCALE = size / 600;
    paper.setup(canvas);
}
window.resizeCanvas = resizeCanvas;

function downloadAsSVG(fileName) {

    if (!fileName) {
        fileName = document.title + '-' + fxhash
    }
    console.log('Exporting SVG, may take a few mins . . .')
    var url = "data:image/svg+xml;utf8," + encodeURIComponent(paper.project.exportSVG({ asString: true, bounds: 'view' }));

    var link = document.createElement("a");
    link.download = fileName;
    link.href = url;
    link.click();
}
window.downloadSVG = downloadAsSVG;

function downloadAsJPEG(fileName) {

    if (!fileName) {
        fileName = document.title + '-' + fxhash
    }
    var url = document.getElementById('myCanvas').toDataURL()

    var link = document.createElement("a");
    link.download = fileName;
    link.href = url;
    link.click();
}
window.downloadJPEG = downloadAsJPEG;

function setup() {
    let canvas = buildCanvas();
    paper.setup(canvas);

    let tool = new paper.Tool();
    tool.onKeyDown = function (event) {
        if (event.key == 'down') {
            downloadAsSVG()
        } else if (event.key == 'up') {
            downloadSize(2400)
        }
    }
}

function downloadSize(size) {
    let canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    paper.setup(canvas);
    main()
    let filename = document.title + '-' + fxhash + '-' + size + 'px';
    var url = canvas.toDataURL()

    var link = document.createElement("a");
    link.download = filename;
    link.href = url;
    link.click();
    canvas.remove();
}
window.downloadSize = downloadSize;

window.onload = () => { setup(); main() };

/**
 * Start here
 */

let scheme;
function main() {
    paper.project.activeLayer.removeChildren();
    // Initialise the PRNG
    fxrand = fxutils.buildFXRAND(fxhash);
    console.log(fxhash);
    RESCALE = paper.view.bounds.width / 600;
    scheme = getColourScheme();
    document.body.style.background = scheme.background;
    buildBackground();

    let density = fxutils.uniform(1.0, 1.6);
    scheme.nib = 1.5 / density;

    let field = new SumField([]);
    const d = 150 * RESCALE;
    let n_select = fxrand();
    let n_charges = 1;
    if (n_select < 0.02) {
        n_charges = 1;
    } else if (n_select < 0.15) {
        n_charges = 2;
    } else if (n_select < 0.7) {
        n_charges = 3;
    } else {
        n_charges = 4;
    }
    let monopoles = []
    for (let i = 0; i < n_charges; i++) {
        let x = 0;
        if (n_charges > 1) {
            x = -d / 2 + d * i / (n_charges - 1);
        }
        let q = fxutils.uniform(-1, 1)
        if (Math.abs(q) < 0.1) {
            q += 0.1 * Math.sign(q);
        }
        let p0 = new MonopoleField(q, paper.view.bounds.center.add(new paper.Point(x, fxutils.uniform(-d, d))));
        monopoles.push(p0);
    }
    let exclusion = new paper.Path();
    exclusion.remove();
    for (let i = 0; i < monopoles.length; i++) {
        field.append(monopoles[i]);
        let temp = new paper.Path.Circle(monopoles[i].origin, 6 * RESCALE);
        temp.remove();
        exclusion = exclusion.unite(temp, { insert: false });

        let thing = new paper.Path.Circle(monopoles[i].origin, 5 * RESCALE)
        thing.strokeColor = scheme.ink;
        thing.strokeWidth = scheme.nib * RESCALE
        makeScribble(thing)
    }
    let a = .02 * paper.view.bounds.width;
    let bounds = new paper.Path.Rectangle(-a, -a, paper.view.bounds.width + 2 * a, paper.view.bounds.height + 2 * a)
    bounds.remove();
    bounds = bounds.subtract(exclusion, { insert: false });

    let bounds_select = fxrand();
    let drawbounds;
    let shape = '';
    let size = fxutils.polydist(0, 1, .65);
    let sizename;
    if (size < .2) {
        sizename = 'Tiny';
    } else if (size < .4) {
        sizename = 'Small';
    } else if (size < .7) {
        sizename = 'Medium';
    } else {
        sizename = 'Large';
    }
    if (bounds_select < 0.5) {
        drawbounds = new paper.Path.RegularPolygon(paper.view.bounds.center, 4, fxutils.interp1d(100, 300, size) * 1.41421356 * RESCALE)
        shape = 'Square';
    } else if (bounds_select < 0.8) {
        drawbounds = new paper.Path.Circle(paper.view.bounds.center, fxutils.interp1d(140, 300, size) * RESCALE)
        shape = 'Circular';
    } else {
        drawbounds = new paper.Path.RegularPolygon(paper.view.bounds.center, 3, fxutils.interp1d(140, 300, size) * RESCALE)
        shape = 'Triangle';
    }
    drawbounds.remove();
    let loopback = fxrand() < 0.5;
    let escape_prob = fxutils.uniform(0.01, 0.1);
    let escape_name;
    if (escape_prob < 0.04) {
        escape_name = 'Low';
    } else if (escape_prob < 0.07) {
        escape_name = 'Medium';
    } else {
        escape_name = 'High';
    }
    let group = new paper.Group();
    let uniform_density = fxrand() < 0.25;
    for (let i = 0; i < monopoles.length; i++) {
        let direction = 1;
        if (monopoles[i].charge < 0) {
            continue;
        }
        let dtheta = 0.1 / density;
        if (!uniform_density) {
            dtheta /= Math.sqrt(monopoles[i].charge + 0.1);
        }
        let origin = monopoles[i].origin;
        for (let theta = 0; theta < 2 * Math.PI; theta += dtheta) {
            const r = 6 * RESCALE;
            let q = new paper.Point(r * Math.cos(theta), r * Math.sin(theta))
            let line = new Flowline(q.add(origin), field);
            line.count = 1000;
            line.alpha = 1 * direction;
            line.strokeWidth = scheme.nib;
            line.fill(bounds)
            line.draw(group, drawbounds, loopback, escape_prob);
        }
    }
    for (let i = 0; i < monopoles.length; i++) {
        let direction = -1;
        if (monopoles[i].charge > 0) {
            continue;
        }
        let dtheta = 0.1 / density;
        if (!uniform_density) {
            dtheta /= Math.sqrt(monopoles[i].charge + 0.1);
        }
        let origin = monopoles[i].origin;
        for (let theta = 0; theta < 2 * Math.PI; theta += dtheta) {
            const r = 6 * RESCALE;
            let q = new paper.Point(r * Math.cos(theta), r * Math.sin(theta))
            q = q.add(origin);
            if (group.hitTest(q, { tolerance: 1 * RESCALE, curves: true })) {
                continue;
            }
            let line = new Flowline(q, field);
            line.count = 1000;
            line.alpha = 1 * direction;
            line.strokeWidth = scheme.nib;
            line.fill(bounds)
            line.draw(group, drawbounds, loopback, escape_prob);
        }
    }

    for (let i = 0; i < 1000; i++) {
        let x = fxutils.uniform(drawbounds.bounds.left, drawbounds.bounds.right);
        let y = fxutils.uniform(drawbounds.bounds.top, drawbounds.bounds.bottom);
        let q = new paper.Point(x, y);
        if (drawbounds.contains(q)) {
            if (!group.hitTest(q, { tolerance: 20 * RESCALE, curves: true })) {
                let line = new Flowline(q, field);
                line.count = 1000;
                line.alpha = 1;
                line.strokeWidth = scheme.nib;
                line.fillBoth(bounds)
                line.draw(group, drawbounds, loopback, escape_prob);
            }
        }
    }

    let lineroughness = fxutils.polydist(0.05, .5, 2);
    let lineroughnessname;
    if (lineroughness < 0.2) {
        lineroughnessname = 'Low';
    } else if (lineroughness < 0.35) {
        lineroughnessname = 'Medium';
    } else {
        lineroughnessname = 'High';
    }

    for (let i = 0; i < group.children.length; i++) {
        makeScribble(group.children[i], lineroughness, 8, 0.4, 16);
    }

    let density_name;
    if (density < 1.2) {
        density_name = 'Low';
    } else if (density < 1.4) {
        density_name = 'Medium';
    } else {
        density_name = 'High';
    }

    window.$fxhashFeatures = {
        "Charges": monopoles.length,
        "Line Roughness": lineroughnessname,
        "Paper": scheme.name,
        "Ink": scheme.inkname,
        "Crop": shape,
        "Uniform Density": uniform_density,
        "Density Scale": density_name,
        "Size": sizename,
        "Containment": escape_name,
    }

    paper.view.update();
}

window.setup = setup;
window.draw = main;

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
    let cutoff = fxutils.uniform(0, ends * RESCALE);
    for (let offset = cutoff; offset < path.length - cutoff; offset += 2 * RESCALE) {
        let q = path.getPointAt(offset);
        let n = path.getNormalAt(offset);
        let noise = fxutils.uniform(-1, 1) * noiselevel * RESCALE;
        let p = q.add(n.multiply(noise));
        newpath.add(p);
        if (fxrand() < skipprob) {
            offset += fxrand() * skipdist * RESCALE;
            newpath.strokeWidth = path.strokeWidth;
            newpath.strokeColor = path.strokeColor;
            newpath.strokeJoin = 'round';
            newpath.strokeCap = 'round';
            newpath = new paper.Path();
            group.addChild(newpath);
            newpath.add(path.getPointAt(offset))
        }
    }
    newpath.strokeWidth = path.strokeWidth;
    newpath.strokeColor = path.strokeColor;
    newpath.strokeJoin = 'round';
    newpath.strokeCap = 'round';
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
     * @param {paper.Path} exclusion 
     */
    fillBoth(bounds) {
        this.segments = [];
        let point = this.init.clone();
        for (let i = 0; i < this.count; i++) {
            let delta = this.field.get(point);
            let dist = Math.sqrt(delta.dot(delta));
            delta = delta.multiply(1 / dist)
            let deltaP = new paper.Point(delta.x, delta.y);
            point = point.add(deltaP.multiply(this.alpha * RESCALE));
            if (!bounds.contains(point)) {
                let nearestPoint = bounds.getNearestPoint(point);
                this.segments.push(nearestPoint)
                break;
            }
            this.segments.push(point)
        }
        point = this.init.clone();
        for (let i = 0; i < this.count; i++) {
            let delta = this.field.get(point);
            let dist = Math.sqrt(delta.dot(delta));
            delta = delta.multiply(1 / dist)
            let deltaP = new paper.Point(delta.x, delta.y);
            point = point.add(deltaP.multiply(-this.alpha * RESCALE));

            if (!bounds.contains(point)) {
                let nearestPoint = bounds.getNearestPoint(point);
                this.segments.unshift(nearestPoint)
                break;
            }
            this.segments.unshift(point)
        }
    }

    /**
     * 
     * @param {paper.Group} group 
     */
    draw(group, bounds, loopback, escape_prob) {
        let path;
        path = new paper.Path()
        path.strokeColor = scheme.ink;
        path.strokeWidth = this.strokeWidth * RESCALE;
        path.remove();
        group.addChild(path);
        let loop = loopback & bounds.contains(this.segments[0]) & bounds.contains(this.segments[this.segments.length - 1]);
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
                path.strokeColor = scheme.ink;
                path.strokeWidth = this.strokeWidth * RESCALE;
                path.remove();
                group.addChild(path);
            } else if (!drawing & paper.view.bounds.contains(query) & loop) {
                drawing = true;
                path = new paper.Path()
                path.strokeColor = scheme.ink;
                path.strokeWidth = this.strokeWidth * RESCALE;
                path.remove();
                group.addChild(path);
            } else if (!paper.view.bounds.contains(query)) {
                drawing = false;
            } else if (drawing) {
                if ((fxrand() < escape_prob) & !loop) {
                    drawing = false;
                } else {
                    path.add(query);
                }
            }
        }
    }
}

class ColourScheme {
    constructor() {
        this.background = '#FFFAF5';
        this.ink = '#000000';
        this.name = 'white';
        this.inkname = 'black';
        this.nib = 1.2;
    }
}

function getColourScheme() {
    let scheme = new ColourScheme();
    let bg_select = fxrand();
    if (bg_select < 0.80) {
        scheme.background = '#FFFAF5';
        scheme.name = 'White';
        setDarkInk(scheme)
    } else if (bg_select < 0.95) {
        scheme.background = '#fff3f0';
        scheme.name = 'Pink';
        setDarkInk(scheme)
    } else {
        scheme.background = '#080808';
        scheme.name = 'Blackout';
        setLightInk(scheme)
    }
    return scheme;
}

/**
 * 
 * @param {ColourScheme} scheme 
 */
function setLightInk(scheme) {
    let ink_select = fxrand(); // Just to make the call so consistent with previous.
    scheme.ink = '#ffffff';
    scheme.inkname = 'Bleedproof White';
}

/**
 * 
 * @param {ColourScheme} scheme 
 */
function setDarkInk(scheme) {
    let ink_select = fxrand();
    if (ink_select < 0.8) {
        scheme.ink = '#000000';
        scheme.inkname = 'India Ink';
    } else if (ink_select < 0.9) {
        scheme.ink = '#473321f0'
        scheme.inkname = 'Walnut Ink';
    } else {
        scheme.ink = '#002147';
        scheme.inkname = 'Diamine Oxford Blue';
    }
}

function buildBackground() {
    // Create an empty raster placed at view center.
    let raster = new paper.Raster(paper.view.size, paper.view.center);
    // This shouldn't be needed but clearly a bug in paperjs.
    raster.position = paper.view.center;
    raster.size = paper.view.size;
    // Perlin nosiegen
    let perlin = new fxutils.perlin.MultiDensityPerlin2D([0, 0, 0, 0, 0, .3, .8, 1.2, .5]);
    function heightmap(x, y) {
        return 1E-4 * perlin.perlin(.6 * x, y) + 1E-5 * perlin.perlin(2 * x, 2 * y);
    }
    function dhdy(x, y) {
        const eps = 1E-6;
        return (heightmap(x, y + eps) - heightmap(x, y)) / eps;
    }
    for (let i = 0; i < raster.width; i++) {
        for (let j = 0; j < raster.height; j++) {
            // ...set a random color.
            let xr = i / raster.width;
            let yr = j / raster.height;
            let noise = dhdy(xr, yr);
            let colour = new paper.Color(scheme.background);
            colour = colour.add(noise);
            raster.setPixel(i, j, colour);
        }
    }
}