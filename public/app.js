class TreeRingSimulation {
    constructor() {
        this.canvas = document.getElementById('treeCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        this.devicePixelRatio = window.devicePixelRatio || 1;
        this.baseWidth = 500;
        this.baseHeight = 500;
        
        this.canvas.width = this.baseWidth * this.devicePixelRatio;
        this.canvas.height = this.baseHeight * this.devicePixelRatio;
        this.canvas.style.width = `${this.baseWidth}px`;
        this.canvas.style.height = `${this.baseHeight}px`;
        this.ctx.scale(this.devicePixelRatio, this.devicePixelRatio);
        
        this.centerX = this.baseWidth / 2;
        this.centerY = this.baseHeight / 2;
        this.maxRadius = Math.min(this.centerX, this.centerY) - 10;
        
        this.years = [];
        this.rings = [];
        this.currentYearIndex = 0;
        this.isAnimating = false;
        this.animationId = null;
        this.currentModelName = 'pine';
        this.growthModel = GrowthModelRegistry.create(this.currentModelName);
        
        this.initClimateData();
        this.initSpeciesSelector();
        this.bindEvents();
        this.updateMonthGrid();
        this.updateYearSelect();
        this.loadSavedSimulations();
        this.drawInitialTree();
    }

    initSpeciesSelector() {
        const select = document.getElementById('speciesSelect');
        const descriptionDiv = document.getElementById('speciesDescription');
        
        const models = GrowthModelRegistry.getAllModels();
        select.innerHTML = '';
        
        models.forEach(model => {
            const option = document.createElement('option');
            option.value = model.name;
            option.textContent = model.instance.getName();
            select.appendChild(option);
        });
        
        select.value = this.currentModelName;
        
        const updateDescription = () => {
            const model = GrowthModelRegistry.create(select.value);
            const config = model.getConfig();
            descriptionDiv.innerHTML = `
                <strong>${config.name}</strong><br>
                ${config.description || '标准树木生长模型'}<br>
                <small>早材基数: ${config.earlywoodBase}px | 晚材基数: ${config.latewoodBase}px</small>
            `;
        };
        
        select.addEventListener('change', () => {
            this.currentModelName = select.value;
            this.growthModel = GrowthModelRegistry.create(this.currentModelName);
            updateDescription();
            this.reset();
        });
        
        updateDescription();
    }

    setGrowthModel(modelName) {
        if (GrowthModelRegistry.getAvailableNames().includes(modelName)) {
            this.currentModelName = modelName;
            this.growthModel = GrowthModelRegistry.create(modelName);
            document.getElementById('speciesSelect').value = modelName;
            return true;
        }
        return false;
    }

    getGrowthModel() {
        return this.growthModel;
    }

    initClimateData() {
        const yearCount = parseInt(document.getElementById('yearCount').value);
        const baseTemp = [0, 2, 8, 15, 20, 25, 28, 27, 22, 15, 8, 3];
        const basePrecip = [30, 35, 50, 60, 80, 100, 120, 110, 80, 60, 45, 35];
        
        this.years = [];
        for (let y = 0; y < yearCount; y++) {
            const months = [];
            for (let m = 0; m < 12; m++) {
                months.push({
                    temperature: baseTemp[m] + (Math.random() - 0.5) * 5,
                    precipitation: basePrecip[m] + (Math.random() - 0.5) * 30
                });
            }
            this.years.push(months);
        }
    }

    bindEvents() {
        document.getElementById('yearCount').addEventListener('input', (e) => {
            document.getElementById('yearCountValue').textContent = `${e.target.value} 年`;
            this.initClimateData();
            this.updateYearSelect();
            this.updateMonthGrid();
            this.reset();
        });

        document.getElementById('animSpeed').addEventListener('input', (e) => {
            document.getElementById('animSpeedValue').textContent = `${e.target.value}x`;
        });

        document.getElementById('yearSelect').addEventListener('change', (e) => {
            this.currentYearIndex = parseInt(e.target.value);
            document.getElementById('currentYearDisplay').textContent = this.currentYearIndex + 1;
            this.updateMonthGrid();
        });

        document.getElementById('applyToAll').addEventListener('click', () => {
            const currentYearData = this.years[this.currentYearIndex];
            for (let i = 0; i < this.years.length; i++) {
                this.years[i] = JSON.parse(JSON.stringify(currentYearData));
            }
            this.updateMonthGrid();
            this.showStatus('已应用到所有年份！');
        });

        document.getElementById('startBtn').addEventListener('click', () => {
            if (this.isAnimating) {
                this.stopAnimation();
            } else {
                this.startSimulation();
            }
        });

        document.getElementById('resetBtn').addEventListener('click', () => {
            this.reset();
        });

        document.getElementById('saveBtn').addEventListener('click', () => {
            this.saveSimulation();
        });

        document.getElementById('downloadBtn').addEventListener('click', () => {
            this.downloadImage();
        });
    }

    downloadImage() {
        if (this.rings.length === 0) {
            this.showStatus('请先生长年轮后再下载！');
            return;
        }

        const scale = parseInt(document.getElementById('exportScale').value);
        const quality = document.getElementById('exportQuality').value;
        const withBackground = document.getElementById('exportBg').checked;
        const withGrain = document.getElementById('exportGrain').checked;

        this.showStatus('正在生成高清图片...');

        setTimeout(() => {
            try {
                const dataUrl = this.getHighResolutionImage(scale, {
                    withBackground,
                    withGrain,
                    quality
                });

                const link = document.createElement('a');
                const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
                link.download = `年轮_${this.growthModel.getName().replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, '')}_${timestamp}.png`;
                link.href = dataUrl;
                link.click();

                this.showStatus('下载成功！');
            } catch (error) {
                console.error('下载失败:', error);
                this.showStatus('下载失败，请重试');
            }
        }, 100);
    }

    updateYearSelect() {
        const select = document.getElementById('yearSelect');
        select.innerHTML = '';
        for (let i = 0; i < this.years.length; i++) {
            const option = document.createElement('option');
            option.value = i;
            option.textContent = `第 ${i + 1} 年`;
            select.appendChild(option);
        }
        select.value = this.currentYearIndex;
    }

    updateMonthGrid() {
        const grid = document.getElementById('monthGrid');
        const months = ['一月', '二月', '三月', '四月', '五月', '六月', 
                       '七月', '八月', '九月', '十月', '十一月', '十二月'];
        const currentYearData = this.years[this.currentYearIndex];
        
        grid.innerHTML = '';
        months.forEach((month, index) => {
            const data = currentYearData[index];
            const card = document.createElement('div');
            card.className = 'month-card';
            card.innerHTML = `
                <div class="month-name">${month}</div>
                <div>🌡️ <input type="number" value="${data.temperature.toFixed(1)}" 
                    data-month="${index}" data-type="temp" step="0.5" min="-10" max="40"
                    style="width: 50px; padding: 2px; border-radius: 3px; border: none; font-size: 10px;">°C</div>
                <div>💧 <input type="number" value="${data.precipitation.toFixed(0)}" 
                    data-month="${index}" data-type="precip" step="5" min="0" max="300"
                    style="width: 50px; padding: 2px; border-radius: 3px; border: none; font-size: 10px;">mm</div>
            `;
            grid.appendChild(card);
        });

        grid.querySelectorAll('input').forEach(input => {
            input.addEventListener('change', (e) => {
                const month = parseInt(e.target.dataset.month);
                const type = e.target.dataset.type;
                const value = parseFloat(e.target.value);
                if (type === 'temp') {
                    this.years[this.currentYearIndex][month].temperature = value;
                } else {
                    this.years[this.currentYearIndex][month].precipitation = value;
                }
            });
        });
    }

    calculateGrowth(yearData) {
        return this.growthModel.computeGrowth(yearData);
    }

    parseRgbColor(colorString) {
        const match = colorString.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
        if (match) {
            return {
                r: parseInt(match[1]),
                g: parseInt(match[2]),
                b: parseInt(match[3])
            };
        }
        return { r: 139, g: 90, b: 43 };
    }

    interpolateColor(color1, color2, t) {
        const rgb1 = typeof color1 === 'string' ? this.parseRgbColor(color1) : color1;
        const rgb2 = typeof color2 === 'string' ? this.parseRgbColor(color2) : color2;
        return {
            r: Math.round(rgb1.r + (rgb2.r - rgb1.r) * t),
            g: Math.round(rgb1.g + (rgb2.g - rgb1.g) * t),
            b: Math.round(rgb1.b + (rgb2.b - rgb1.b) * t)
        };
    }

    rgbToString(rgb) {
        return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
    }

    createSmoothGradient(startRadius, endRadius, colorStops) {
        const gradient = this.ctx.createRadialGradient(
            this.centerX, this.centerY, startRadius,
            this.centerX, this.centerY, endRadius
        );
        colorStops.forEach(stop => {
            gradient.addColorStop(stop.position, stop.color);
        });
        return gradient;
    }

    drawInitialTree() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        const pithRadius = 8;
        this.ctx.beginPath();
        this.ctx.arc(this.centerX, this.centerY, pithRadius, 0, Math.PI * 2);
        this.ctx.fillStyle = '#3d2817';
        this.ctx.fill();
        
        this.currentRadius = pithRadius;
        this.rings = [];
    }

    drawRing(ringData, startRadius, previousRingColor = null) {
        const { earlywoodWidth, latewoodWidth, earlywoodColor, latewoodColor, isDormant } = ringData;
        const totalWidth = earlywoodWidth + latewoodWidth;
        const endRadius = startRadius + totalWidth;
        
        const earlywoodRgb = this.parseRgbColor(earlywoodColor);
        const latewoodRgb = this.parseRgbColor(latewoodColor);
        
        const colorStops = [];
        
        if (previousRingColor) {
            const prevRgb = this.parseRgbColor(previousRingColor);
            colorStops.push({ position: 0, color: this.rgbToString(this.interpolateColor(prevRgb, earlywoodRgb, 0.5)) });
        } else {
            colorStops.push({ position: 0, color: earlywoodColor });
        }
        
        colorStops.push({ position: 0.1, color: this.rgbToString(this.interpolateColor(colorStops[0].color, earlywoodRgb, 0.7)) });
        colorStops.push({ position: 0.25, color: earlywoodColor });
        colorStops.push({ position: 0.4, color: this.rgbToString(this.interpolateColor(earlywoodRgb, latewoodRgb, 0.15)) });
        colorStops.push({ position: 0.55, color: this.rgbToString(this.interpolateColor(earlywoodRgb, latewoodRgb, 0.4)) });
        colorStops.push({ position: 0.7, color: this.rgbToString(this.interpolateColor(earlywoodRgb, latewoodRgb, 0.75)) });
        colorStops.push({ position: 0.85, color: latewoodColor });
        colorStops.push({ position: 0.95, color: this.rgbToString({ r: Math.round(latewoodRgb.r * 0.82), g: Math.round(latewoodRgb.g * 0.82), b: Math.round(latewoodRgb.b * 0.82) }) });
        colorStops.push({ position: 1.0, color: this.rgbToString({ r: Math.round(latewoodRgb.r * 0.75), g: Math.round(latewoodRgb.g * 0.75), b: Math.round(latewoodRgb.b * 0.75) }) });
        
        const ringGradient = this.createSmoothGradient(startRadius, endRadius, colorStops);

        this.ctx.beginPath();
        this.ctx.arc(this.centerX, this.centerY, endRadius, 0, Math.PI * 2);
        this.ctx.arc(this.centerX, this.centerY, startRadius, 0, Math.PI * 2, true);
        this.ctx.fillStyle = ringGradient;
        this.ctx.fill();

        if (!isDormant) {
            const boundaryWidth = Math.max(0.5, totalWidth * 0.05);
            const boundaryGradient = this.createSmoothGradient(
                endRadius - boundaryWidth,
                endRadius + boundaryWidth,
                [
                    { position: 0, color: 'rgba(0, 0, 0, 0)' },
                    { position: 0.3, color: 'rgba(20, 15, 8, 0.15)' },
                    { position: 0.5, color: 'rgba(40, 25, 15, 0.3)' },
                    { position: 0.7, color: 'rgba(20, 15, 8, 0.15)' },
                    { position: 1.0, color: 'rgba(0, 0, 0, 0)' }
                ]
            );

            this.ctx.beginPath();
            this.ctx.arc(this.centerX, this.centerY, endRadius + boundaryWidth, 0, Math.PI * 2);
            this.ctx.arc(this.centerX, this.centerY, endRadius - boundaryWidth, 0, Math.PI * 2, true);
            this.ctx.fillStyle = boundaryGradient;
            this.ctx.fill();
        }

        return endRadius;
    }

    addWoodGrain(radius, color) {
        const grainCount = 20;
        this.ctx.save();
        for (let i = 0; i < grainCount; i++) {
            const angle = (Math.PI * 2 * i) / grainCount + Math.random() * 0.2;
            const length = radius * (0.3 + Math.random() * 0.4);
            const startR = radius * (0.5 + Math.random() * 0.3);
            
            this.ctx.beginPath();
            this.ctx.moveTo(
                this.centerX + Math.cos(angle) * startR,
                this.centerY + Math.sin(angle) * startR
            );
            this.ctx.lineTo(
                this.centerX + Math.cos(angle) * (startR + length),
                this.centerY + Math.sin(angle) * (startR + length)
            );
            this.ctx.strokeStyle = color;
            this.ctx.lineWidth = 0.5 + Math.random();
            this.ctx.globalAlpha = 0.1 + Math.random() * 0.1;
            this.ctx.stroke();
        }
        this.ctx.restore();
    }

    startSimulation() {
        if (this.isAnimating) return;
        
        this.isAnimating = true;
        document.getElementById('startBtn').textContent = '⏸ 暂停模拟';
        document.getElementById('status').className = 'status animating';
        document.getElementById('status').textContent = '正在生长...';

        this.drawInitialTree();
        let yearIndex = 0;
        const speed = parseInt(document.getElementById('animSpeed').value);
        const delay = 300 / speed;
        let previousLatewoodColor = null;

        const animate = () => {
            if (yearIndex >= this.years.length) {
                this.stopAnimation();
                this.showStatus('生长完成！');
                this.addWoodGrain(this.currentRadius, 'rgba(60, 40, 20, 0.3)');
                return;
            }

            const ringData = this.calculateGrowth(this.years[yearIndex]);
            this.rings.push(ringData);
            
            if (this.currentRadius + ringData.totalWidth < this.maxRadius) {
                this.currentRadius = this.drawRing(ringData, this.currentRadius, previousLatewoodColor);
                previousLatewoodColor = ringData.latewoodColor;
            }

            yearIndex++;
            this.updateInfo(yearIndex);

            this.animationId = setTimeout(animate, delay);
        };

        animate();
    }

    stopAnimation() {
        this.isAnimating = false;
        document.getElementById('startBtn').textContent = '▶ 开始生长模拟';
        document.getElementById('status').className = 'status';
        if (this.animationId) {
            clearTimeout(this.animationId);
            this.animationId = null;
        }
    }

    reset() {
        this.stopAnimation();
        this.drawInitialTree();
        this.updateInfo(0);
        this.showStatus('已重置');
    }

    updateInfo(yearCount) {
        document.getElementById('infoYears').textContent = yearCount;
        document.getElementById('infoRadius').textContent = `${this.currentRadius.toFixed(1)} px`;
        
        if (this.rings.length > 0) {
            const avgEarly = this.rings.reduce((sum, r) => sum + r.earlywoodWidth, 0) / this.rings.length;
            const avgLate = this.rings.reduce((sum, r) => sum + r.latewoodWidth, 0) / this.rings.length;
            const dormantCount = this.rings.filter(r => r.isDormant).length;
            const species = this.rings[0].species || this.growthModel.getName();
            
            document.getElementById('infoEarlywood').textContent = `${avgEarly.toFixed(2)} px`;
            document.getElementById('infoLatewood').textContent = `${avgLate.toFixed(2)} px`;
        }
    }

    showStatus(message) {
        const status = document.getElementById('status');
        status.textContent = message;
        setTimeout(() => {
            if (!this.isAnimating) {
                status.textContent = '准备就绪';
            }
        }, 2000);
    }

    createSmoothGradientForContext(ctx, startRadius, endRadius, colorStops) {
        const gradient = ctx.createRadialGradient(
            this.centerX, this.centerY, startRadius,
            this.centerX, this.centerY, endRadius
        );
        colorStops.forEach(stop => {
            gradient.addColorStop(stop.position, stop.color);
        });
        return gradient;
    }

    getHighResolutionImage(exportScale = 2, options = {}) {
        const { 
            withBackground = true, 
            withGrain = true,
            quality = 'high'
        } = options;
        
        const tempCanvas = document.createElement('canvas');
        const exportWidth = this.baseWidth * exportScale;
        const exportHeight = this.baseHeight * exportScale;
        tempCanvas.width = exportWidth;
        tempCanvas.height = exportHeight;
        
        const tempCtx = tempCanvas.getContext('2d');
        tempCtx.imageSmoothingEnabled = true;
        tempCtx.imageSmoothingQuality = quality;
        tempCtx.scale(exportScale, exportScale);
        
        if (withBackground) {
            const bgGradient = tempCtx.createRadialGradient(
                this.centerX, this.centerY, 0,
                this.centerX, this.centerY, exportWidth / 2
            );
            bgGradient.addColorStop(0, '#3d2914');
            bgGradient.addColorStop(0.7, '#2a1a0a');
            bgGradient.addColorStop(1, '#1a0f05');
            tempCtx.fillStyle = bgGradient;
            tempCtx.fillRect(0, 0, exportWidth / exportScale, exportHeight / exportScale);
        }
        
        const pithRadius = 8;
        const pithGradient = tempCtx.createRadialGradient(
            this.centerX, this.centerY, 0,
            this.centerX, this.centerY, pithRadius
        );
        pithGradient.addColorStop(0, '#4a3020');
        pithGradient.addColorStop(1, '#3d2817');
        tempCtx.beginPath();
        tempCtx.arc(this.centerX, this.centerY, pithRadius, 0, Math.PI * 2);
        tempCtx.fillStyle = pithGradient;
        tempCtx.fill();
        
        let drawRadius = pithRadius;
        let prevLatewoodColor = null;
        
        this.rings.forEach(ringData => {
            if (drawRadius + ringData.totalWidth * 1.1 < exportWidth / exportScale / 2 - 15) {
                drawRadius = this.drawRingToContext(tempCtx, ringData, drawRadius, prevLatewoodColor, exportScale);
                prevLatewoodColor = ringData.latewoodColor;
            }
        });
        
        if (withGrain) {
            this.addWoodGrainToContext(tempCtx, drawRadius, 'rgba(60, 40, 20, 0.3)', exportScale);
        }
        
        return tempCanvas.toDataURL('image/png');
    }

    drawRingToContext(ctx, ringData, startRadius, previousRingColor = null, scale = 1) {
        const { earlywoodWidth, latewoodWidth, earlywoodColor, latewoodColor, isDormant } = ringData;
        const totalWidth = earlywoodWidth + latewoodWidth;
        const endRadius = startRadius + totalWidth;
        
        const earlywoodRgb = this.parseRgbColor(earlywoodColor);
        const latewoodRgb = this.parseRgbColor(latewoodColor);
        
        const colorStops = [];
        
        if (previousRingColor) {
            const prevRgb = this.parseRgbColor(previousRingColor);
            colorStops.push({ position: 0, color: this.rgbToString(this.interpolateColor(prevRgb, earlywoodRgb, 0.5)) });
        } else {
            colorStops.push({ position: 0, color: earlywoodColor });
        }
        
        colorStops.push({ position: 0.08, color: this.rgbToString(this.interpolateColor(colorStops[0].color, earlywoodRgb, 0.6)) });
        colorStops.push({ position: 0.22, color: earlywoodColor });
        colorStops.push({ position: 0.38, color: this.rgbToString(this.interpolateColor(earlywoodRgb, latewoodRgb, 0.1)) });
        colorStops.push({ position: 0.52, color: this.rgbToString(this.interpolateColor(earlywoodRgb, latewoodRgb, 0.35)) });
        colorStops.push({ position: 0.68, color: this.rgbToString(this.interpolateColor(earlywoodRgb, latewoodRgb, 0.7)) });
        colorStops.push({ position: 0.82, color: latewoodColor });
        colorStops.push({ position: 0.94, color: this.rgbToString({ r: Math.round(latewoodRgb.r * 0.82), g: Math.round(latewoodRgb.g * 0.82), b: Math.round(latewoodRgb.b * 0.82) }) });
        colorStops.push({ position: 1.0, color: this.rgbToString({ r: Math.round(latewoodRgb.r * 0.75), g: Math.round(latewoodRgb.g * 0.75), b: Math.round(latewoodRgb.b * 0.75) }) });
        
        const ringGradient = this.createSmoothGradientForContext(ctx, startRadius, endRadius, colorStops);

        ctx.beginPath();
        ctx.arc(this.centerX, this.centerY, endRadius, 0, Math.PI * 2);
        ctx.arc(this.centerX, this.centerY, startRadius, 0, Math.PI * 2, true);
        ctx.fillStyle = ringGradient;
        ctx.fill();

        if (!isDormant) {
            const boundaryWidth = Math.max(0.4, totalWidth * 0.04);
            const boundaryGradient = this.createSmoothGradientForContext(
                ctx,
                endRadius - boundaryWidth,
                endRadius + boundaryWidth,
                [
                    { position: 0, color: 'rgba(0, 0, 0, 0)' },
                    { position: 0.25, color: 'rgba(15, 10, 5, 0.12)' },
                    { position: 0.5, color: 'rgba(35, 22, 12, 0.28)' },
                    { position: 0.75, color: 'rgba(15, 10, 5, 0.12)' },
                    { position: 1.0, color: 'rgba(0, 0, 0, 0)' }
                ]
            );

            ctx.beginPath();
            ctx.arc(this.centerX, this.centerY, endRadius + boundaryWidth, 0, Math.PI * 2);
            ctx.arc(this.centerX, this.centerY, endRadius - boundaryWidth, 0, Math.PI * 2, true);
            ctx.fillStyle = boundaryGradient;
            ctx.fill();
        }

        return endRadius;
    }

    addWoodGrainToContext(ctx, radius, color, scale = 1) {
        const grainCount = Math.round(20 * scale);
        ctx.save();
        for (let i = 0; i < grainCount; i++) {
            const angle = (Math.PI * 2 * i) / grainCount + Math.random() * 0.2;
            const length = radius * (0.3 + Math.random() * 0.4);
            const startR = radius * (0.5 + Math.random() * 0.3);
            
            ctx.beginPath();
            ctx.moveTo(
                this.centerX + Math.cos(angle) * startR,
                this.centerY + Math.sin(angle) * startR
            );
            ctx.lineTo(
                this.centerX + Math.cos(angle) * (startR + length),
                this.centerY + Math.sin(angle) * (startR + length)
            );
            ctx.strokeStyle = color;
            ctx.lineWidth = (0.5 + Math.random()) / scale;
            ctx.globalAlpha = 0.1 + Math.random() * 0.1;
            ctx.stroke();
        }
        ctx.restore();
    }

    async saveSimulation() {
        const name = document.getElementById('saveName').value || `模拟-${Date.now()}`;
        const exportScale = parseInt(document.getElementById('exportScale').value);
        const exportQuality = document.getElementById('exportQuality').value;
        
        try {
            const climateResponse = await fetch('/api/climate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name,
                    years: this.years,
                    growthModel: this.currentModelName,
                    species: this.growthModel.getName()
                })
            });
            const climateData = await climateResponse.json();

            const imageData = this.rings.length > 0 ? this.getHighResolutionImage(exportScale, {
                quality: exportQuality,
                withBackground: document.getElementById('exportBg').checked,
                withGrain: document.getElementById('exportGrain').checked
            }) : this.canvas.toDataURL('image/png');
            
            await fetch('/api/ring-images', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    imageData,
                    climateId: climateData.id,
                    resolution: `${this.baseWidth * exportScale}x${this.baseHeight * exportScale}`,
                    species: this.growthModel.getName(),
                    scale: exportScale,
                    quality: exportQuality
                })
            });

            this.showStatus('保存成功！');
            this.loadSavedSimulations();
        } catch (error) {
            this.showStatus('保存失败: ' + error.message);
        }
    }

    async loadSavedSimulations() {
        try {
            const response = await fetch('/api/climate');
            const data = await response.json();
            
            const list = document.getElementById('savedList');
            list.innerHTML = '';
            
            data.forEach(item => {
                const div = document.createElement('div');
                div.className = 'saved-item';
                div.innerHTML = `
                    <div>
                        <div style="font-weight: bold;">${item.name}</div>
                        <div style="font-size: 10px; opacity: 0.7;">
                            🌲 ${item.species || '未知'} | 📅 ${item.years.length}年
                        </div>
                    </div>
                    <button class="delete-btn" data-id="${item.id}">删除</button>
                `;
                
                div.querySelector('div').addEventListener('click', () => {
                    this.loadSimulation(item);
                });
                
                div.querySelector('.delete-btn').addEventListener('click', async (e) => {
                    e.stopPropagation();
                    await this.deleteSimulation(item.id);
                });
                
                list.appendChild(div);
            });
        } catch (error) {
            console.error('加载失败:', error);
        }
    }

    loadSimulation(item) {
        this.years = item.years;
        
        if (item.growthModel) {
            this.setGrowthModel(item.growthModel);
        }
        
        document.getElementById('yearCount').value = item.years.length;
        document.getElementById('yearCountValue').textContent = `${item.years.length} 年`;
        this.updateYearSelect();
        this.updateMonthGrid();
        this.reset();
        this.showStatus(`已加载: ${item.name}`);
    }

    async deleteSimulation(id) {
        try {
            await fetch(`/api/climate/${id}`, { method: 'DELETE' });
            this.loadSavedSimulations();
            this.showStatus('已删除');
        } catch (error) {
            this.showStatus('删除失败');
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new TreeRingSimulation();
});
