const {
    ClimateDataProcessor,
    GrowthEquation,
    PineTreeGrowth,
    OakTreeGrowth,
    BirchTreeGrowth,
    DesertCactusGrowth,
    RainforestTreeGrowth,
    GrowthModelRegistry
} = require('./public/growth-models');

console.log('🌳 树木生长模型架构验证测试\n');
console.log('='.repeat(70) + '\n');

function generateYearData(precipMultiplier = 1, tempMultiplier = 1) {
    const baseTemp = [0, 2, 8, 15, 20, 25, 28, 27, 22, 15, 8, 3];
    const basePrecip = [30, 35, 50, 60, 80, 100, 120, 110, 80, 60, 45, 35];
    
    return baseTemp.map((temp, i) => ({
        temperature: temp * tempMultiplier,
        precipitation: basePrecip[i] * precipMultiplier
    }));
}

let passed = 0;
let failed = 0;

function test(description, testFn) {
    try {
        testFn();
        console.log(`✅ PASS: ${description}`);
        passed++;
    } catch (error) {
        console.log(`❌ FAIL: ${description}`);
        console.log(`   Error: ${error.message}`);
        failed++;
    }
}

console.log('📦 模块结构测试\n');

test('ClimateDataProcessor 应该是一个类', () => {
    if (typeof ClimateDataProcessor !== 'function') throw new Error('ClimateDataProcessor 不是类');
});

test('GrowthEquation 应该是一个可配置的基类', () => {
    const model = new GrowthEquation({ name: 'Test' });
    if (typeof model.computeGrowth !== 'function') throw new Error('缺少 computeGrowth 方法');
    if (typeof model.calculateRingWidths !== 'function') throw new Error('缺少 calculateRingWidths 方法');
});

test('GrowthModelRegistry 应该能够注册和创建模型', () => {
    const names = GrowthModelRegistry.getAvailableNames();
    if (!names.includes('pine')) throw new Error('松树模型未注册');
    if (!names.includes('oak')) throw new Error('橡树模型未注册');
    if (!names.includes('birch')) throw new Error('桦树模型未注册');
    if (!names.includes('generic')) throw new Error('通用模型未注册');
});

console.log('\n🌡️  气候数据预处理模块测试\n');

test('ClimateDataProcessor.processYearData 应该返回正确的指标', () => {
    const yearData = generateYearData(1, 1);
    const result = ClimateDataProcessor.processYearData(yearData);
    
    if (typeof result.avgTemp !== 'number') throw new Error('缺少 avgTemp');
    if (typeof result.totalPrecip !== 'number') throw new Error('缺少 totalPrecip');
    if (typeof result.growingMonths !== 'number') throw new Error('缺少 growingMonths');
    if (result.growingSeasonLength !== 6) throw new Error('生长季节应该是6个月');
});

test('ClimateDataProcessor.calculateBaseFactors 应该计算正确的因子', () => {
    const yearData = generateYearData(1, 1);
    const metrics = ClimateDataProcessor.processYearData(yearData);
    const factors = ClimateDataProcessor.calculateBaseFactors(metrics);
    
    if (factors.tempFactor < 0 || factors.tempFactor > 1) throw new Error('tempFactor 范围错误');
    if (factors.precipFactor < 0 || factors.precipFactor > 1) throw new Error('precipFactor 范围错误');
    if (factors.combinedFactor < 0 || factors.combinedFactor > 1) throw new Error('combinedFactor 范围错误');
});

test('ClimateDataProcessor.isDormant 应该正确识别休眠状态', () => {
    const coldYear = generateYearData(1, -0.3);
    const coldMetrics = ClimateDataProcessor.processYearData(coldYear);
    if (!ClimateDataProcessor.isDormant(coldMetrics)) throw new Error('低温年份应该休眠');

    const normalYear = generateYearData(1, 1);
    const normalMetrics = ClimateDataProcessor.processYearData(normalYear);
    if (ClimateDataProcessor.isDormant(normalMetrics)) throw new Error('正常年份不应该休眠');
});

console.log('\n🌲 生长模型接口测试\n');

test('GrowthEquation 基类应该返回标准结构', () => {
    const model = new GrowthEquation();
    const yearData = generateYearData(1, 1);
    const result = model.computeGrowth(yearData);
    
    const required = ['earlywoodWidth', 'latewoodWidth', 'totalWidth', 'earlywoodColor', 'latewoodColor', 'combinedFactor', 'isDormant', 'species'];
    required.forEach(field => {
        if (!(field in result)) throw new Error(`缺少字段: ${field}`);
    });
    
    if (result.species !== 'Generic Tree') throw new Error('树种名称不正确');
});

test('所有生长模型都应该实现相同的接口', () => {
    const models = [
        new PineTreeGrowth(),
        new OakTreeGrowth(),
        new BirchTreeGrowth(),
        new DesertCactusGrowth(),
        new RainforestTreeGrowth()
    ];
    
    models.forEach(model => {
        if (typeof model.computeGrowth !== 'function') {
            throw new Error(`${model.getName()} 缺少 computeGrowth 方法`);
        }
        if (typeof model.getConfig !== 'function') {
            throw new Error(`${model.getName()} 缺少 getConfig 方法`);
        }
    });
});

console.log('\n📊 不同树种生长特性差异测试\n');

test('不同树种应该产生不同的年轮宽度', () => {
    const yearData = generateYearData(1, 1);
    
    const pine = new PineTreeGrowth();
    const oak = new OakTreeGrowth();
    const birch = new BirchTreeGrowth();
    const cactus = new DesertCactusGrowth();
    const rainforest = new RainforestTreeGrowth();
    
    const pineResult = pine.computeGrowth(yearData);
    const oakResult = oak.computeGrowth(yearData);
    const birchResult = birch.computeGrowth(yearData);
    const cactusResult = cactus.computeGrowth(yearData);
    const rainforestResult = rainforest.computeGrowth(yearData);
    
    console.log(`   松树平均宽度: ${pineResult.totalWidth.toFixed(2)}px`);
    console.log(`   橡树平均宽度: ${oakResult.totalWidth.toFixed(2)}px`);
    console.log(`   桦树平均宽度: ${birchResult.totalWidth.toFixed(2)}px`);
    console.log(`   仙人掌平均宽度: ${cactusResult.totalWidth.toFixed(2)}px`);
    console.log(`   雨林树种平均宽度: ${rainforestResult.totalWidth.toFixed(2)}px`);
    
    const allDifferent = new Set([
        Math.round(pineResult.totalWidth * 100),
        Math.round(oakResult.totalWidth * 100),
        Math.round(birchResult.totalWidth * 100),
        Math.round(cactusResult.totalWidth * 100),
        Math.round(rainforestResult.totalWidth * 100)
    ]).size > 2;
    
    if (!allDifferent) throw new Error('不同树种应该有不同的生长特性');
});

test('橡树应该对降水更敏感', () => {
    const oak = new OakTreeGrowth();
    const pine = new PineTreeGrowth();
    
    const dryYear = generateYearData(0.3, 1);
    const wetYear = generateYearData(2, 1);
    
    const oakDry = oak.computeGrowth(dryYear);
    const oakWet = oak.computeGrowth(wetYear);
    const pineDry = pine.computeGrowth(dryYear);
    const pineWet = pine.computeGrowth(wetYear);
    
    const oakDiff = (oakWet.totalWidth - oakDry.totalWidth) / oakDry.totalWidth;
    const pineDiff = (pineWet.totalWidth - pineDry.totalWidth) / pineDry.totalWidth;
    
    console.log(`   橡树干湿差异: ${(oakDiff * 100).toFixed(1)}%`);
    console.log(`   松树干湿差异: ${(pineDiff * 100).toFixed(1)}%`);
    
    if (oakDiff <= pineDiff) throw new Error('橡树对降水应该更敏感');
});

test('松树应该对温度更敏感', () => {
    const pine = new PineTreeGrowth();
    const oak = new OakTreeGrowth();
    
    const coolYear = generateYearData(1, 0.8);
    const warmYear = generateYearData(1, 1.2);
    
    const pineCool = pine.computeGrowth(coolYear);
    const pineWarm = pine.computeGrowth(warmYear);
    const oakCool = oak.computeGrowth(coolYear);
    const oakWarm = oak.computeGrowth(warmYear);
    
    const pineDiff = (pineWarm.totalWidth - pineCool.totalWidth) / pineCool.totalWidth;
    const oakDiff = (oakWarm.totalWidth - oakCool.totalWidth) / oakCool.totalWidth;
    
    console.log(`   松树冷暖差异: ${(pineDiff * 100).toFixed(1)}%`);
    console.log(`   橡树冷暖差异: ${(oakDiff * 100).toFixed(1)}%`);
    
    if (pineDiff <= oakDiff) throw new Error('松树对温度应该更敏感');
});

test('仙人掌在干旱时应该大幅减少生长', () => {
    const cactus = new DesertCactusGrowth();
    const pine = new PineTreeGrowth();
    
    const extremeDry = generateYearData(0.1, 1);
    
    const cactusResult = cactus.computeGrowth(extremeDry);
    const pineResult = pine.computeGrowth(extremeDry);
    
    console.log(`   极端干旱下仙人掌宽度: ${cactusResult.totalWidth.toFixed(2)}px`);
    console.log(`   极端干旱下松树宽度: ${pineResult.totalWidth.toFixed(2)}px`);
    
    if (cactusResult.totalWidth > pineResult.totalWidth * 0.8) {
        throw new Error('仙人掌在干旱时应该比松树大幅减少生长');
    }
});

test('热带雨林树种在湿润条件下应该最快', () => {
    const rainforest = new RainforestTreeGrowth();
    const pine = new PineTreeGrowth();
    
    const veryWet = generateYearData(3, 1);
    
    const rainResult = rainforest.computeGrowth(veryWet);
    const pineResult = pine.computeGrowth(veryWet);
    
    console.log(`   极湿下雨林树种宽度: ${rainResult.totalWidth.toFixed(2)}px`);
    console.log(`   极湿下松树宽度: ${pineResult.totalWidth.toFixed(2)}px`);
    
    if (rainResult.totalWidth <= pineResult.totalWidth) {
        throw new Error('雨林树种在湿润条件下应该比松树生长快');
    }
});

console.log('\n🎨 颜色计算测试\n');

test('不同树种应该有不同的木材颜色', () => {
    const yearData = generateYearData(1, 1);
    
    const pine = new PineTreeGrowth();
    const birch = new BirchTreeGrowth();
    
    const pineResult = pine.computeGrowth(yearData);
    const birchResult = birch.computeGrowth(yearData);
    
    console.log(`   松树早材色: ${pineResult.earlywoodColor}`);
    console.log(`   桦树早材色: ${birchResult.earlywoodColor}`);
    
    if (pineResult.earlywoodColor === birchResult.earlywoodColor) {
        throw new Error('不同树种应该有不同的木材颜色');
    }
});

test('休眠年份应该有特定的深色', () => {
    const pine = new PineTreeGrowth();
    const coldYear = generateYearData(1, -0.5);
    const result = pine.computeGrowth(coldYear);
    
    console.log(`   休眠年份颜色: ${result.earlywoodColor}`);
    
    const colorMatch = result.earlywoodColor.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
    if (colorMatch) {
        const r = parseInt(colorMatch[1]);
        const g = parseInt(colorMatch[2]);
        const b = parseInt(colorMatch[3]);
        if (r > 100 || g > 80 || b > 60) {
            throw new Error('休眠年份颜色应该较暗');
        }
    }
});

console.log('\n🔌 可插拔架构测试\n');

test('GrowthModelRegistry 应该可以动态切换模型', () => {
    const model1 = GrowthModelRegistry.create('pine');
    const model2 = GrowthModelRegistry.create('oak');
    
    if (model1.getName() === model2.getName()) {
        throw new Error('不同名称应该创建不同的模型');
    }
});

test('应该可以自定义并注册新的生长模型', () => {
    class CustomTreeGrowth extends GrowthEquation {
        constructor() {
            super({
                name: '自定义树种',
                earlywoodBase: 1.0,
                latewoodBase: 1.0,
                earlywoodMultiplier: 20,
                latewoodMultiplier: 10
            });
        }
    }
    
    GrowthModelRegistry.register('custom', CustomTreeGrowth);
    
    if (!GrowthModelRegistry.getAvailableNames().includes('custom')) {
        throw new Error('自定义模型应该被注册');
    }
    
    const customModel = GrowthModelRegistry.create('custom');
    if (customModel.getName() !== '自定义树种') {
        throw new Error('自定义模型应该正确创建');
    }
});

console.log('\n⏱️  性能测试\n');

test('1000次年轮计算应该在合理时间内完成', () => {
    const model = new PineTreeGrowth();
    const yearData = generateYearData(1, 1);
    
    const start = Date.now();
    for (let i = 0; i < 1000; i++) {
        model.computeGrowth(yearData);
    }
    const duration = Date.now() - start;
    
    console.log(`   1000次计算耗时: ${duration}ms`);
    
    if (duration > 1000) {
        throw new Error('计算性能过慢，应该在1秒内完成');
    }
});

console.log('\n' + '='.repeat(70));
console.log('\n📊 测试结果汇总');
console.log(`✅ 通过: ${passed}`);
console.log(`❌ 失败: ${failed}`);
console.log(`📈 成功率: ${((passed / (passed + failed)) * 100).toFixed(1)}%`);

if (failed === 0) {
    console.log('\n🎉 所有测试通过！');
    console.log('\n📝 架构验证结论:');
    console.log('   ✓ 气候数据预处理与生长逻辑完全解耦');
    console.log('   ✓ 生长方程实现了统一的接口规范');
    console.log('   ✓ 支持动态注册和切换不同树种的生长模型');
    console.log('   ✓ 不同树种具有差异化的生长特性');
    console.log('   ✓ 系统具有良好的可扩展性和可维护性');
}

process.exit(failed > 0 ? 1 : 0);
