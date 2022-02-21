/**
 * Class for 2d vectors
 * @property {number} x
 * @property {number} y
 */
class Vec2 {
    /**
     * 
     * @param {number} x 
     * @param {number} y 
     */
    constructor(x, y) {
        if (x == undefined) {
            x = 0;
        }
        if (y == undefined) {
            y = 0;
        }
        this.x = x;
        this.y = y;
    }

    norm() {
        return Math.sqrt(this.x ** 2 + this.y ** 2);
    }

    increment(that) {
        this.x += that.x;
        this.y += that.y;
    }

    /**
     * 
     * @param {Vec2} that 
     */
    add(that) {
        return new Vec2(
            this.x + that.x,
            this.y + that.y
        )
    }

    /**
     * 
     * @param {Vec2} that 
     */
    sub(that) {
        return new Vec2(
            this.x - that.x,
            this.y - that.y
        )
    }

    /**
     * @param {number} that 
     */
    times(that) {
        return new Vec2(
            this.x * that,
            this.y * that
        )
    }

    normalise() {
        let l = this.norm()
        this.x /= l;
        this.y /= l;
        return this;
    }


    copy() {
        return new Vec2(
            this.x,
            this.y
        )
    }

    heading() {
        return Math.atan2(this.y, this.x);
    }
}

/**
 * Add a to b
 * @param {Vec2} a 
 * @param {Vec2} b 
 */
function addVec2(a, b) {
    return new Vec2(a.x + b.x, a.y + b.y);
}

/**
 * Subract b from a
 * @param {Vec2} a 
 * @param {Vec2} b 
 */
function subVec2(a, b) {
    return new Vec2(a.x - b.x, a.y - b.y);
}

/**
 * Dot product of two vec2s
 * @param {Vec2} a 
 * @param {Vec2} b 
 */
function dotVec2(a, b) {
    return (a.x * b.x) + (a.y * b.y);
}

/**
 * Multiply a * b
 * @param {number} a 
 * @param {Vec2} v vector
 */
function mulVec2(a, v) {
    return new Vec2(v.x * a, v.y * a);
}

/**
 * Distance between vec2s
 * @param {Vec2} a 
 * @param {Vec2} b 
 */
function distVec2(a, b) {
    return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

/**
 * Interpolate between a and b in 1d
 * @param {number} a First value
 * @param {number} b Second value
 * @param {number} x Interpolating value
 * @returns {number}
 */
function interp1d(a, b, x) {
    x = Math.min(Math.max(x, 0), 1)
    return a * (1 - x) + b * x;
}

/**
 * Generate random unit vector in 2d
 */
function randomVector2D() {
    const theta = fxrand() * 2 * Math.PI;
    return new Vec2(Math.cos(theta), Math.sin(theta));
}

/**
 * Generate random unit vector in 3d
 */
function randomVector3D() {
    // Generate a random point in cube
    let test_vec;
    do {
        test_vec = new Vec3(2 * fxrand() - 1, 2 * fxrand() - 1, 2 * fxrand() - 1);
    } while (test_vec.norm() > 1)
    return multiplyVec3(1. / test_vec.norm(), test_vec)
}


/**
 * Very quick hashing function.
 * @param {string} str 
 */
function xmur3(str) {
    for (var i = 0, h = 1779033703 ^ str.length; i < str.length; i++)
        h = Math.imul(h ^ str.charCodeAt(i), 3432918353),
            h = h << 13 | h >>> 19;
    return function () {
        h = Math.imul(h ^ h >>> 16, 2246822507);
        h = Math.imul(h ^ h >>> 13, 3266489909);
        return (h ^= h >>> 16) >>> 0;
    }
}

/**
 * 
 */
class Perlin3DGenerator {

    getGridGradient(ix, iy, iz) {
        // Create xmur3 state:
        var seed = xmur3(ix + "." + iy + "." + iz);
        // Output four 32-bit hashes to provide the seed for sfc32.
        var rand = sfc32(seed(), seed(), seed(), seed());
        // How have seeded prng with coordinates.

        let test_vec;
        // Generate evenly disributed random point on n-sphere with hypercube rejection method.
        // Test vector in n-cube until inside n-sphere, then normalise, takes longer in higher dimentions. (proportional to volume of unit n-sphere)
        // Probability of correct guess in 3d is pi / 6 ~ 50%.
        do {
            test_vec = new Vec3(2 * rand() - 1, 2 * rand() - 1, 2 * rand() - 1);
        } while (test_vec.norm() > 1)
        return multiplyVec3(1. / test_vec.norm(), test_vec)
    }

    /**
     * Calculate dot product between distance vector and grid vector.
     * @param {number} ix Grid coordinate for vector x
     * @param {number} iy Grid coordinate for vector y
     * @param {number} x Query coordinate
     * @param {number} y Query coordinate
     * @returns {number}
     */
    dotGridGradient(ix, iy, iz, x, y, z) {
        const dx = x - ix;
        const dy = y - iy;
        const dz = z - iz;
        const d = new Vec3(dx, dy, dz)
        const g = this.getGridGradient(ix, iy, iz);
        return dotVec3(g, d);
    }

    perlin(x, y, z) {
        // Claculate our grid verticies.
        let x0 = Math.floor(x);
        let x1 = x0 + 1;
        let y0 = Math.floor(y);
        let y1 = y0 + 1;
        let z0 = Math.floor(z);
        let z1 = z0 + 1;

        // Calculate interpolation weights
        const sx = x - x0;
        const sy = y - y0;
        const sz = z - z0;

        let n0, n1, ix0, ix1, iy0, iy1;
        // Interpolate along y = y0, z = z0 line
        n0 = this.dotGridGradient(x0, y0, z0, x, y, z);
        n1 = this.dotGridGradient(x1, y0, z0, x, y, z);
        ix0 = interp1d(n0, n1, sx);

        // Interpolate along y = y1 line
        n0 = this.dotGridGradient(x0, y1, z0, x, y, z);
        n1 = this.dotGridGradient(x1, y1, z0, x, y, z);
        ix1 = interp1d(n0, n1, sx);
        // Interpolate between y at z = z0
        iy0 = interp1d(ix0, ix1, sy);

        // Interpolate along y = y0, z = z1 line
        n0 = this.dotGridGradient(x0, y0, z1, x, y, z);
        n1 = this.dotGridGradient(x1, y0, z1, x, y, z);
        ix0 = interp1d(n0, n1, sx);

        // Interpolate along y = y1, z = z1 line
        n0 = this.dotGridGradient(x0, y1, z1, x, y, z);
        n1 = this.dotGridGradient(x1, y1, z1, x, y, z);
        ix1 = interp1d(n0, n1, sx);
        // Interpolate between y at z = z1
        iy1 = interp1d(ix0, ix1, sy);
        return interp1d(iy0, iy1, sz)
    }
}

class MultiDensityPerlin3D {
    constructor(weights) {
        this.weights = weights;
        this.generator = new Perlin3DGenerator();
        this.offsets = []
        for (let i = 0; i < weights.length; i++) {
            let row = [fxrand() * 0x10, fxrand() * 0x10, fxrand() * 0x10];
            this.offsets.push(row);
        }
    }

    perlin(x, y, z) {
        let value = 0;
        for (let i = 0; i < this.weights.length; i++) {
            let f = 2 ** (i + 1);
            let offset = this.offsets[i];
            value += this.weights[i] * this.generator.perlin(f * (x + offset[0]), f * (y + offset[1]), f * (z + offset[1]));
        }
        return value;
    }
}


/**
 * 
 */
class Perlin2DGenerator {

    getGridGradient(ix, iy) {
        // Create xmur3 state:
        var seed = xmur3(ix + "." + iy);
        // Output four 32-bit hashes to provide the seed for sfc32.
        var rand = sfc32(seed(), seed(), seed(), seed());
        // How have seeded prng with coordinates.

        let theta = rand() * Math.PI * 2;
        return new Vec2(Math.cos(theta), Math.sin(theta));
    }

    /**
     * Calculate dot product between distance vector and grid vector.
     * @param {number} ix Grid coordinate for vector x
     * @param {number} iy Grid coordinate for vector y
     * @param {number} x Query coordinate
     * @param {number} y Query coordinate
     * @returns {number}
     */
    dotGridGradient(ix, iy, x, y) {
        const dx = x - ix;
        const dy = y - iy;
        const d = new Vec2(dx, dy)
        const g = this.getGridGradient(ix, iy);
        return dotVec2(g, d);
    }

    perlin(x, y) {
        // Claculate our grid verticies.
        let x0 = Math.floor(x);
        let x1 = x0 + 1;
        let y0 = Math.floor(y);
        let y1 = y0 + 1;

        // Calculate interpolation weights
        const sx = x - x0;
        const sy = y - y0;

        let n0, n1, ix0, ix1, iy0, iy1;
        // Interpolate along y = y0 line
        n0 = this.dotGridGradient(x0, y0, x, y);
        n1 = this.dotGridGradient(x1, y0, x, y);
        ix0 = interp1d(n0, n1, sx);

        // Interpolate along y = y1 line
        n0 = this.dotGridGradient(x0, y1, x, y);
        n1 = this.dotGridGradient(x1, y1, x, y);
        ix1 = interp1d(n0, n1, sx);
        // Interpolate between y
        iy0 = interp1d(ix0, ix1, sy);

        return iy0
    }
}

class MultiDensityPerlin2D {
    constructor(weights) {
        this.weights = weights;
        this.generator = new Perlin2DGenerator();
        this.offsets = []
        for (let i = 0; i < weights.length; i++) {
            let row = [fxrand() * 0x10, fxrand() * 0x10];
            this.offsets.push(row);
        }
    }

    perlin(x, y) {
        let value = 0;
        for (let i = 0; i < this.weights.length; i++) {
            let f = 2 ** (i + 1);
            let offset = this.offsets[i];
            value += this.weights[i] * this.generator.perlin(f * (x + offset[0]), f * (y + offset[1]));
        }
        return value;
    }
}