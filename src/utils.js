export let fxutils = {
    /**
     * Interpolate between a and b in 1d
     * @param {number} a First value
     * @param {number} b Second value
     * @param {number} x Interpolating value
     * @returns {number}
     */
    interp1d(a, b, x) {
        x = Math.min(Math.max(x, 0), 1)
        return a * (1 - x) + b * x;
    },

    /**
     * Table lookup for evenly spaced values (assuming [0, 1] normalised) with interpolation
     * @param {number[]} T Table to lookup
     * @param {number} x [0, 1] normalised interpolation index
     * @returns {number}
     */
    tableLookup(x, T) {
        const n = T.length;
        // Which pair of values are we interpolating between
        const bin = Math.floor(x * (n - 1));
        // What is our [0, 1] normalised interpolation index for this bin.
        const bin_width = 1 / (n - 1);
        const bin_interp = (x - bin_width * bin) / bin_width;
        if (bin >= n - 1) {
            return T[n - 1];
        } else if (bin < 0) {
            return T[0];
        } else {
            return interp1d(T[bin], T[bin + 1], bin_interp);
        }
    },

    /**
     * Map [0, 1] normalised random number to normal distribution
     * @param {number} x value to normalise
     * @param {number} mu mean
     * @param {number} sig max
     */
    distNormal(x, mu, sig) {
        // Inverse error function tabluated values. (maxing at 3 sigma)
        const inverf = [0, 0.0889, 0.1791, 0.2725, 0.3708, 0.4769, 0.5951, 0.7329, 0.9062, 1.163, 3]
        if (x > 0.5) {
            // Renormalise s to [0, 1]
            // s == 0 --> return mu
            // s == 1 --> return mu + 4.2 sig
            let s = clamp(2 * x - 1, 0, 1);
            return mu + tableLookup(s, inverf) * sig * 1.4142;
        } else {
            let s = clamp(1 - 2 * x, 0, 1);
            return mu - tableLookup(s, inverf) * sig * 1.4142;
        }
    },

    /**
     * Clamp x in [a, b]
     * @param {number} x value to clamp
     * @param {number} a min
     * @param {number} b max
     */
    clamp(x, a, b) {
        return Math.min(Math.max(x, a), b);
    },

    /**
     * Take x in [a, b], normalise to [0, 1]
     * @param {number} x value to normalise
     * @param {number} a min
     * @param {number} b max
     */
    normalise(x, a, b) {
        return (x - a) / (b - a);
    },

    /**
     * Take x in [a, b], normalise to [0, 1] with clamping.
     * @param {number} x value to normalise
     * @param {number} a min
     * @param {number} b max
     */
    nclamp(x, a, b) {
        return clamp(normalise(x, a, b), 0, 1);
    },

    /**
     * Map random number in [a, b]
     * @param {number} a min
     * @param {number} b max
     */
    uniform(a, b) {
        return a + fxrand() * (b - a);
    },

    /**
     * Polynomially distributed
     * @param {number} a min
     * @param {number} b max
     * @param {number} e powerscaling
     */
    polydist(a, b, e) {
        return a + fxrand() ** e * (b - a);
    },

    /**
     * Sample from A with random number x
     * @param {number} x selection value
     * @param {any[]} A set
     */
    sample(x, A) {
        return A[Math.floor(clamp(x, 0, 1) * A.length)];
    },

    shuffleArray(rand, array) {
        let curId = array.length;
        // There remain elements to shuffle
        while (0 !== curId) {
            // Pick a remaining element
            let randId = Math.floor(rand() * curId);
            curId -= 1;
            // Swap it with the current element.
            let tmp = array[curId];
            array[curId] = array[randId];
            array[randId] = tmp;
        }
        return array;
    },

    /**
     * Map [0, 1] to n steps in [0, 1]
     * @param {number} x Value to stagger
     * @param {number} lut Number of steps
     */
    stagger(x, lut) {
        return Math.floor(x * lut) / lut;
    },


    /**
     * Vectors
     */

    /**
     * Class for 2d vectors
     * @property {number} x
     * @property {number} y
     */
    Vec2: class {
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
    },

    /**
     * Add a to b
     * @param {Vec2} a 
     * @param {Vec2} b 
     */
    addVec2(a, b) {
        return new Vec2(a.x + b.x, a.y + b.y);
    },

    /**
     * Subract b from a
     * @param {Vec2} a 
     * @param {Vec2} b 
     */
    subVec2(a, b) {
        return new Vec2(a.x - b.x, a.y - b.y);
    },

    /**
     * Dot product of two vec2s
     * @param {Vec2} a 
     * @param {Vec2} b 
     */
    dotVec2(a, b) {
        return (a.x * b.x) + (a.y * b.y);
    },

    /**
     * Multiply a * b
     * @param {number} a 
     * @param {Vec2} v vector
     */
    mulVec2(a, v) {
        return new Vec2(v.x * a, v.y * a);
    },

    /**
     * Distance between vec2s
     * @param {Vec2} a 
     * @param {Vec2} b 
     */
    distVec2(a, b) {
        return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
    },

    /**
     * Generate random unit vector in 2d
     */
    randomVector2D() {
        const theta = fxrand() * 2 * Math.PI;
        return new fxutils.Vec2(Math.cos(theta), Math.sin(theta));
    },

    /**
     * FXHASH rng options
     */
    /**
     * Build a prng from fxhash.
     * @param {string} fxhash hash to use as seed
     * @returns 
     */
    buildFXRAND(fxhash) {
        let alphabet = "123456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ"
        let b58dec = (str) => str.split('').reduce((p, c, i) => p + alphabet.indexOf(c) * (Math.pow(alphabet.length, str.length - i - 1)), 0)
        let fxhashTrunc = fxhash.slice(2)
        let regex = new RegExp(".{" + ((fxhash.length / 4) | 0) + "}", 'g')
        let hashes = fxhashTrunc.match(regex).map(h => b58dec(h))
        let sfc32 = (a, b, c, d) => {
            return () => {
                a |= 0; b |= 0; c |= 0; d |= 0
                var t = (a + b | 0) + d | 0
                d = d + 1 | 0
                a = b ^ b >>> 9
                b = c + (c << 3) | 0
                c = c << 21 | c >>> 11
                c = c + t | 0
                return (t >>> 0) / 4294967296
            }
        }
        return sfc32(...hashes)
    },
}

let perlin = {

    /**
     * Very quick hashing function.
     * @param {string} str 
     */
    xmur3(str) {
        for (var i = 0, h = 1779033703 ^ str.length; i < str.length; i++)
            h = Math.imul(h ^ str.charCodeAt(i), 3432918353),
                h = h << 13 | h >>> 19;
        return function () {
            h = Math.imul(h ^ h >>> 16, 2246822507);
            h = Math.imul(h ^ h >>> 13, 3266489909);
            return (h ^= h >>> 16) >>> 0;
        }
    },

    getGridGradient(ix, iy) {
        // Create xmur3 state:
        var seed = perlin.xmur3(ix + "." + iy);
        // Output four 32-bit hashes to provide the seed for sfc32.
        var rand = sfc32(seed(), seed(), seed(), seed());
        // How have seeded prng with coordinates.

        let theta = rand() * Math.PI * 2;
        return new fxutils.Vec2(Math.cos(theta), Math.sin(theta));
    },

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
        const d = new fxutils.Vec2(dx, dy)
        const g = perlin.getGridGradient(ix, iy);
        return fxutils.dotVec2(g, d);
    },

    perlin2d(x, y) {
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
        n0 = perlin.dotGridGradient(x0, y0, x, y);
        n1 = perlin.dotGridGradient(x1, y0, x, y);
        ix0 = fxutils.interp1d(n0, n1, sx);

        // Interpolate along y = y1 line
        n0 = perlin.dotGridGradient(x0, y1, x, y);
        n1 = perlin.dotGridGradient(x1, y1, x, y);
        ix1 = fxutils.interp1d(n0, n1, sx);
        // Interpolate between y
        iy0 = fxutils.interp1d(ix0, ix1, sy);

        return iy0
    },

    MultiDensityPerlin2D: class {
        constructor(weights) {
            this.weights = weights;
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
                value += this.weights[i] * perlin.perlin2d(f * (x + offset[0]), f * (y + offset[1]));
            }
            return value;
        }
    }
}

fxutils.perlin = perlin;

export default fxutils;