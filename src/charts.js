

let chartData = []; 
let tempUnitSymbol = '°C';


export function renderHourlyChart(svg, hourlyData, unitSymbol = '°C') {
  chartData = hourlyData;
  tempUnitSymbol = unitSymbol;
  
  if (!svg) return;
  svg.innerHTML = ''; 

  const width = 1000;
  const height = 200;
  const paddingLeft = 30;
  const paddingRight = 30;
  const paddingTop = 35;
  const paddingBottom = 40;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;
  const numPoints = hourlyData.length;
  const dx = chartWidth / (numPoints - 1);

  
  const temps = hourlyData.map(d => d.temp);
  const minTemp = Math.min(...temps);
  const maxTemp = Math.max(...temps);
  const tempRange = maxTemp - minTemp || 1;

  
  const getY = (temp) => {
    const ratio = (temp - minTemp) / tempRange;
    return height - paddingBottom - ratio * chartHeight;
  };

  
  const points = hourlyData.map((d, idx) => ({
    x: paddingLeft + idx * dx,
    y: getY(d.temp),
    temp: d.temp,
    pop: d.pop,
    time: d.time
  }));

  
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  
  
  const areaGrad = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
  areaGrad.setAttribute('id', 'chart-area-gradient');
  areaGrad.setAttribute('x1', '0');
  areaGrad.setAttribute('y1', '0');
  areaGrad.setAttribute('x2', '0');
  areaGrad.setAttribute('y2', '1');
  areaGrad.innerHTML = `
    <stop offset="0%" stop-color="var(--theme-color-primary)" stop-opacity="0.35"/>
    <stop offset="100%" stop-color="var(--theme-color-primary)" stop-opacity="0.0"/>
  `;
  defs.appendChild(areaGrad);

  
  const lineGrad = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
  lineGrad.setAttribute('id', 'chart-line-gradient');
  lineGrad.setAttribute('x1', '0');
  lineGrad.setAttribute('y1', '0');
  lineGrad.setAttribute('x2', '1');
  lineGrad.setAttribute('y2', '0');
  lineGrad.innerHTML = `
    <stop offset="0%" stop-color="var(--theme-color-primary)"/>
    <stop offset="100%" stop-color="var(--theme-accent)"/>
  `;
  defs.appendChild(lineGrad);
  svg.appendChild(defs);

  
  points.forEach((p) => {
    if (p.pop > 0) {
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      const barHeight = (p.pop / 100) * 45; 
      rect.setAttribute('x', p.x - 6);
      rect.setAttribute('y', height - paddingBottom - barHeight);
      rect.setAttribute('width', 12);
      rect.setAttribute('height', barHeight);
      rect.setAttribute('fill', 'var(--theme-color-primary)');
      rect.setAttribute('opacity', '0.15');
      rect.setAttribute('rx', '3');
      svg.appendChild(rect);
    }
  });

  
  let pathD = `M ${points[0].x} ${points[0].y}`;
  let areaD = `M ${points[0].x} ${height - paddingBottom} L ${points[0].x} ${points[0].y}`;

  for (let i = 0; i < points.length - 1; i++) {
    const curr = points[i];
    const next = points[i + 1];
    
    const cpX1 = curr.x + dx * 0.45;
    const cpY1 = curr.y;
    const cpX2 = next.x - dx * 0.45;
    const cpY2 = next.y;
    
    pathD += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${next.x} ${next.y}`;
    areaD += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${next.x} ${next.y}`;
  }

  areaD += ` L ${points[points.length - 1].x} ${height - paddingBottom} Z`;

  
  const areaPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  areaPath.setAttribute('d', areaD);
  areaPath.setAttribute('fill', 'url(#chart-area-gradient)');
  svg.appendChild(areaPath);

  
  const linePath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  linePath.setAttribute('d', pathD);
  linePath.setAttribute('fill', 'none');
  linePath.setAttribute('stroke', 'url(#chart-line-gradient)');
  linePath.setAttribute('stroke-width', '3');
  linePath.setAttribute('stroke-linecap', 'round');
  svg.appendChild(linePath);

  
  const hoverLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  hoverLine.setAttribute('id', 'chart-hover-line');
  hoverLine.setAttribute('y1', paddingTop - 10);
  hoverLine.setAttribute('y2', height - paddingBottom);
  hoverLine.setAttribute('stroke', 'rgba(255, 255, 255, 0.25)');
  hoverLine.setAttribute('stroke-width', '1');
  hoverLine.setAttribute('stroke-dasharray', '3,3');
  hoverLine.style.display = 'none';
  svg.appendChild(hoverLine);

  const hoverDot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  hoverDot.setAttribute('id', 'chart-hover-dot');
  hoverDot.setAttribute('r', '6');
  hoverDot.setAttribute('fill', 'var(--theme-accent)');
  hoverDot.setAttribute('stroke', '#fff');
  hoverDot.setAttribute('stroke-width', '2');
  hoverDot.style.display = 'none';
  svg.appendChild(hoverDot);

  
  points.forEach((p, idx) => {
    
    if (idx % 3 === 0 || idx === numPoints - 1) {
      const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      txt.setAttribute('x', p.x);
      txt.setAttribute('y', p.y - 12);
      txt.setAttribute('fill', 'var(--text-secondary)');
      txt.setAttribute('font-size', '11');
      txt.setAttribute('font-weight', '600');
      txt.setAttribute('text-anchor', 'middle');
      txt.textContent = `${Math.round(p.temp)}°`;
      svg.appendChild(txt);
    }
  });

  
  setupChartInteractions(svg, points, dx, paddingLeft);
}


function setupChartInteractions(svg, points, dx, paddingLeft) {
  const tooltip = document.getElementById('chart-tooltip');
  const hoverLine = svg.getElementById('chart-hover-line');
  const hoverDot = svg.getElementById('chart-hover-dot');
  const hourlyList = document.getElementById('hourly-list');

  const onMove = (e) => {
    const rect = svg.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const svgX = (clientX / rect.width) * 1000;

    
    let idx = Math.round((svgX - paddingLeft) / dx);
    idx = Math.max(0, Math.min(points.length - 1, idx));
    const point = points[idx];

    
    hoverLine.style.display = '';
    hoverLine.setAttribute('x1', point.x);
    hoverLine.setAttribute('x2', point.x);

    hoverDot.style.display = '';
    hoverDot.setAttribute('cx', point.x);
    hoverDot.setAttribute('cy', point.y);

    
    const svgRect = svg.getBoundingClientRect();
    const tooltipX = (point.x / 1000) * svgRect.width;
    const tooltipY = (point.y / 200) * svgRect.height - 45;

    tooltip.style.opacity = '1';
    tooltip.style.left = `${tooltipX}px`;
    tooltip.style.top = `${tooltipY}px`;
    tooltip.innerHTML = `
      <div style="font-weight:700;">${point.time}</div>
      <div>Temp: <strong>${Math.round(point.temp)}${tempUnitSymbol}</strong></div>
      <div>Rain: <strong>${point.pop}%</strong></div>
    `;

    
    const cards = hourlyList.querySelectorAll('.hourly-item');
    cards.forEach(c => c.style.background = '');
    if (cards[idx]) {
      cards[idx].style.background = 'rgba(255, 255, 255, 0.15)';
      
      
      const cardRect = cards[idx].getBoundingClientRect();
      const listRect = hourlyList.getBoundingClientRect();
      if (cardRect.left < listRect.left || cardRect.right > listRect.right) {
        cards[idx].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  };

  const onLeave = () => {
    hoverLine.style.display = 'none';
    hoverDot.style.display = 'none';
    tooltip.style.opacity = '0';
    
    
    const cards = hourlyList.querySelectorAll('.hourly-item');
    cards.forEach(c => c.style.background = '');
  };

  svg.addEventListener('mousemove', onMove);
  svg.addEventListener('mouseleave', onLeave);
}
