class ClimateDataProcessor {
    static MIN_GROWTH_TEMP = 5;
    static DORMANCY_TEMP = 0;

    static processYearData(yearData) {
        let avgTemp = 0, totalPrecip = 0;
        let monthsAboveZero = 0;

        yearData.forEach(m => {
            avgTemp += m.temperature;
            totalPrecip += m.precipitation;
            if (m.temperature > this.DORMANCY_TEMP) {
                monthsAboveZero++;
            }
        });
        avgTemp /= 12;

        const growingSeasonMonths = yearData.slice(3, 9);
        let growingDegreeDays = 0, growingPrecip = 0, growingMonths = 0;
        
        growingSeasonMonths.forEach(m => {
            if (m.temperature > this.MIN_GROWTH_TEMP) {
                growingDegreeDays += (m.temperature - this.MIN_GROWTH_TEMP) * 30;
                growingMonths++;
            }
            growingPrecip += m.precipitation;
        });

        return {
            avgTemp,
            totalPrecip,
            monthsAboveZero,
            growingDegreeDays,
            growingPrecip,
            growingMonths,
            growingSeasonLength: growingSeasonMonths.length,
            monthlyData: yearData
        };
    }

    static calculateBaseFactors(climateMetrics) {
        const tempFactor = Math.min(1, Math.max(0, (climateMetrics.avgTemp - this.MIN_GROWTH_TEMP) / 20));
        const precipFactor = Math.min(1, climateMetrics.growingPrecip / 600);
        const growthThresholdFactor = climateMetrics.growingMonths / climateMetrics.growingSeasonLength;
        const dormancyFactor = climateMetrics.monthsAboveZero / 12;
        
        return {
            tempFactor,
            precipFactor,
            growthThresholdFactor,
            dormancyFactor,
            combinedFactor: (tempFactor * 0.4 + precipFactor * 0.6) * growthThresholdFactor * dormancyFactor
        };
    }

    static isDormant(climateMetrics) {
        return climateMetrics.avgTemp < this.DORMANCY_TEMP || climateMetrics.growingMonths === 0;
    }
}

class GrowthEquation {
    constructor(config = {}) {
        this.config = {
            name: config.name || 'Generic Tree',
            earlywoodBase: config.earlywoodBase || 0.5,
            latewoodBase: config.latewoodBase || 0.3,
            earlywoodMultiplier: config.earlywoodMultiplier || 9,
            latewoodMultiplier: config.latewoodMultiplier || 4.5,
            randomVariation: config.randomVariation || 0.3,
            dormancyWidth: config.dormancyWidth || { earlywood: 0.1, latewood: 0.05 },
            colorConfig: config.colorConfig || {
                earlywoodBaseLightness: 0.6,
                latewoodBaseDarkness: 0.3,
                tempInfluence: 20,
                darkeningFactor: 0.4
            },
            ...config
        };
    }

    getName() {
        return this.config.name;
    }

    getConfig() {
        return { ...this.config };
    }

    calculateRingWidths(combinedFactor) {
        const randomFactor = 1 + (Math.random() - 0.5) * this.config.randomVariation;
        
        return {
            earlywoodWidth: this.config.earlywoodBase + combinedFactor * this.config.earlywoodMultiplier * randomFactor,
            latewoodWidth: this.config.latewoodBase + combinedFactor * this.config.latewoodMultiplier * randomFactor
        };
    }

    calculateDormancyWidths() {
        return {
            earlywoodWidth: this.config.dormancyWidth.earlywood + Math.random() * 0.1,
            latewoodWidth: this.config.dormancyWidth.latewood + Math.random() * 0.05
        };
    }

    calculateWoodColor(growthFactor, isLatewood, avgTemp, isDormant = false) {
        if (isDormant) {
            return `rgb(60, 45, 35)`;
        }

        const { colorConfig } = this.config;
        
        if (isLatewood) {
            const baseDarkness = colorConfig.latewoodBaseDarkness + (1 - growthFactor) * colorConfig.darkeningFactor;
            const r = Math.floor(80 + (1 - baseDarkness) * 40);
            const g = Math.floor(50 + (1 - baseDarkness) * 30);
            const b = Math.floor(30 + (1 - baseDarkness) * 20);
            return `rgb(${r}, ${g}, ${b})`;
        } else {
            const baseLightness = colorConfig.earlywoodBaseLightness + growthFactor * 0.3;
            const r = Math.floor(180 * baseLightness + (avgTemp / 30) * colorConfig.tempInfluence);
            const g = Math.floor(140 * baseLightness);
            const b = Math.floor(80 * baseLightness);
            return `rgb(${Math.min(255, r)}, ${Math.min(255, g)}, ${Math.min(255, b)})`;
        }
    }

    computeGrowth(yearData) {
        const climateMetrics = ClimateDataProcessor.processYearData(yearData);
        const factors = ClimateDataProcessor.calculateBaseFactors(climateMetrics);
        const isDormant = ClimateDataProcessor.isDormant(climateMetrics);

        let widths;
        if (isDormant) {
            widths = this.calculateDormancyWidths();
        } else {
            widths = this.calculateRingWidths(factors.combinedFactor);
        }

        const earlywoodColor = this.calculateWoodColor(
            factors.combinedFactor, 
            false, 
            climateMetrics.avgTemp, 
            isDormant
        );
        const latewoodColor = this.calculateWoodColor(
            factors.combinedFactor, 
            true, 
            climateMetrics.avgTemp, 
            isDormant
        );

        return {
            ...widths,
            totalWidth: widths.earlywoodWidth + widths.latewoodWidth,
            earlywoodColor,
            latewoodColor,
            combinedFactor: factors.combinedFactor,
            isDormant,
            growingMonths: climateMetrics.growingMonths,
            climateMetrics,
            factors,
            species: this.config.name
        };
    }
}

class PineTreeGrowth extends GrowthEquation {
    constructor() {
        super({
            name: '松树 (Pine)',
            earlywoodBase: 0.8,
            latewoodBase: 0.5,
            earlywoodMultiplier: 10,
            latewoodMultiplier: 6,
            randomVariation: 0.35,
            dormancyWidth: { earlywood: 0.15, latewood: 0.08 },
            colorConfig: {
                earlywoodBaseLightness: 0.55,
                latewoodBaseDarkness: 0.35,
                tempInfluence: 15,
                darkeningFactor: 0.45
            },
            description: '松树对温度敏感，晚材较宽，年轮界限明显'
        });
    }

    calculateRingWidths(combinedFactor) {
        const superResult = super.calculateRingWidths(combinedFactor);
        const tempBonus = Math.min(0.3, combinedFactor * 0.2);
        return {
            earlywoodWidth: superResult.earlywoodWidth,
            latewoodWidth: superResult.latewoodWidth * (1 + tempBonus)
        };
    }
}

class OakTreeGrowth extends GrowthEquation {
    constructor() {
        super({
            name: '橡树 (Oak)',
            earlywoodBase: 0.6,
            latewoodBase: 0.8,
            earlywoodMultiplier: 7,
            latewoodMultiplier: 5,
            randomVariation: 0.25,
            dormancyWidth: { earlywood: 0.1, latewood: 0.1 },
            colorConfig: {
                earlywoodBaseLightness: 0.5,
                latewoodBaseDarkness: 0.4,
                tempInfluence: 25,
                darkeningFactor: 0.5
            },
            description: '橡树对降水敏感，木材密度高，颜色较深'
        });
    }

    calculateRingWidths(combinedFactor) {
        const climateMetrics = this._lastClimateMetrics || { growingPrecip: 500 };
        const precipBonus = Math.min(0.4, (climateMetrics.growingPrecip / 600) * 0.3);
        
        const randomFactor = 1 + (Math.random() - 0.5) * this.config.randomVariation;
        return {
            earlywoodWidth: this.config.earlywoodBase + combinedFactor * this.config.earlywoodMultiplier * randomFactor * (1 + precipBonus),
            latewoodWidth: this.config.latewoodBase + combinedFactor * this.config.latewoodMultiplier * randomFactor
        };
    }

    computeGrowth(yearData) {
        const climateMetrics = ClimateDataProcessor.processYearData(yearData);
        this._lastClimateMetrics = climateMetrics;
        return super.computeGrowth(yearData);
    }
}

class BirchTreeGrowth extends GrowthEquation {
    constructor() {
        super({
            name: '桦树 (Birch)',
            earlywoodBase: 0.4,
            latewoodBase: 0.2,
            earlywoodMultiplier: 12,
            latewoodMultiplier: 3,
            randomVariation: 0.4,
            dormancyWidth: { earlywood: 0.08, latewood: 0.04 },
            colorConfig: {
                earlywoodBaseLightness: 0.75,
                latewoodBaseDarkness: 0.2,
                tempInfluence: 10,
                darkeningFactor: 0.3
            },
            description: '桦树生长快速，早材宽，颜色较浅，年轮均匀'
        });
    }

    calculateWoodColor(growthFactor, isLatewood, avgTemp, isDormant = false) {
        if (isDormant) {
            return `rgb(80, 65, 55)`;
        }

        const { colorConfig } = this.config;
        
        if (isLatewood) {
            const baseDarkness = colorConfig.latewoodBaseDarkness + (1 - growthFactor) * colorConfig.darkeningFactor;
            const r = Math.floor(100 + (1 - baseDarkness) * 50);
            const g = Math.floor(75 + (1 - baseDarkness) * 40);
            const b = Math.floor(55 + (1 - baseDarkness) * 30);
            return `rgb(${r}, ${g}, ${b})`;
        } else {
            const baseLightness = colorConfig.earlywoodBaseLightness + growthFactor * 0.3;
            const r = Math.floor(200 * baseLightness + (avgTemp / 30) * colorConfig.tempInfluence);
            const g = Math.floor(170 * baseLightness);
            const b = Math.floor(120 * baseLightness);
            return `rgb(${Math.min(255, r)}, ${Math.min(255, g)}, ${Math.min(255, b)})`;
        }
    }
}

class DesertCactusGrowth extends GrowthEquation {
    constructor() {
        super({
            name: '仙人掌 (Cactus)',
            earlywoodBase: 0.2,
            latewoodBase: 0.1,
            earlywoodMultiplier: 5,
            latewoodMultiplier: 2,
            randomVariation: 0.5,
            dormancyWidth: { earlywood: 0.05, latewood: 0.02 },
            colorConfig: {
                earlywoodBaseLightness: 0.4,
                latewoodBaseDarkness: 0.5,
                tempInfluence: 5,
                darkeningFactor: 0.6
            },
            description: '仙人掌极度依赖降水，干旱年份几乎停止生长'
        });
    }

    calculateRingWidths(combinedFactor) {
        const superResult = super.calculateRingWidths(combinedFactor);
        if (combinedFactor < 0.3) {
            return {
                earlywoodWidth: superResult.earlywoodWidth * 0.3,
                latewoodWidth: superResult.latewoodWidth * 0.3
            };
        }
        return superResult;
    }
}

class RainforestTreeGrowth extends GrowthEquation {
    constructor() {
        super({
            name: '热带雨林树种',
            earlywoodBase: 1.0,
            latewoodBase: 0.4,
            earlywoodMultiplier: 15,
            latewoodMultiplier: 4,
            randomVariation: 0.2,
            dormancyWidth: { earlywood: 0.2, latewood: 0.1 },
            colorConfig: {
                earlywoodBaseLightness: 0.65,
                latewoodBaseDarkness: 0.25,
                tempInfluence: 30,
                darkeningFactor: 0.35
            },
            description: '热带雨林树种生长快，年轮宽且颜色鲜'
        });
    }

    calculateRingWidths(combinedFactor) {
        const superResult = super.calculateRingWidths(combinedFactor);
        return {
            earlywoodWidth: superResult.earlywoodWidth * (1 + combinedFactor * 0.3),
            latewoodWidth: superResult.latewoodWidth
        };
    }
}

const GrowthModelRegistry = {
    _models: new Map(),

    register(name, modelClass) {
        this._models.set(name, modelClass);
    },

    create(name) {
        const ModelClass = this._models.get(name);
        if (!ModelClass) {
            throw new Error(`Growth model '${name}' not found. Available models: ${this.getAvailableNames().join(', ')}`);
        }
        return new ModelClass();
    },

    getAvailableNames() {
        return Array.from(this._models.keys());
    },

    getAllModels() {
        return Array.from(this._models.entries()).map(([name, cls]) => ({
            name,
            instance: new cls()
        }));
    }
};

GrowthModelRegistry.register('pine', PineTreeGrowth);
GrowthModelRegistry.register('oak', OakTreeGrowth);
GrowthModelRegistry.register('birch', BirchTreeGrowth);
GrowthModelRegistry.register('cactus', DesertCactusGrowth);
GrowthModelRegistry.register('rainforest', RainforestTreeGrowth);
GrowthModelRegistry.register('generic', GrowthEquation);

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        ClimateDataProcessor,
        GrowthEquation,
        PineTreeGrowth,
        OakTreeGrowth,
        BirchTreeGrowth,
        DesertCactusGrowth,
        RainforestTreeGrowth,
        GrowthModelRegistry
    };
}
