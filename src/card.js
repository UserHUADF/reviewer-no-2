(function (root) {
  'use strict';
  const E = root.ReviewerEngine;
  const V = root.ReviewerView;
  const ink = '#24211c', red = '#bf321f', dim = '#665d4e';
  const pad = value => String(value).padStart(2, '0');
  const serif = '"Journal", "Songti SC", "SimSun", serif';
  const sans = '"PingFang SC", "Microsoft YaHei", sans-serif';

  function wrap(c, text, maxWidth) {
    const lines = [];
    let line = '';
    for (const letter of text) {
      const exceeds = c.measureText(line + letter).width > maxWidth;
      if (exceeds && !'，。、？！”）'.includes(letter)) {
        lines.push(line);
        line = '';
      }
      line += letter;
    }
    if (line) lines.push(line);
    return lines;
  }

  // 只绘制游戏生成的结局评语和计数。玩家输入的批注不进入图片。
  async function draw(state) {
    const art = new Image();
    const ending = E.endings[state.ending];
    art.src = ending.art < 8 ? root.ReviewerPortraits : root.ReviewerMoods;
    await Promise.all([art.decode(), document.fonts.ready]);
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1440;
    const c = canvas.getContext('2d', { alpha: false });
    const text = (value,x,y,size,color=ink,font=serif,weight=900,align='center') => {
      c.font = weight + ' ' + size + 'px ' + font;
      c.textAlign = align;
      c.fillStyle = color;
      c.fillText(value,x,y);
    };
    const rule = (x,y,w,h,color=ink) => {
      c.fillStyle = color;
      c.fillRect(x,y,w,h);
    };
    rule(0,0,1080,1440,'#f9f1df');
    for (let i=0;i<68000;i++) {
      c.fillStyle = i%2 ? 'rgba(108,72,20,.06)' : 'rgba(255,255,255,.32)';
      c.fillRect(Math.random()*1080, Math.random()*1440, 2, 1);
    }
    text('荒诞学报', 78, 113, 52, ink, serif, 900, 'left');
    text('VOL. 02   /   NO. ' + pad(state.issue),1002,106,29,dim,'monospace',700,'right');
    rule(78,147,924,4);
    rule(78,157,924,1);
    const cell = ending.art - 5;
    const [x,y,size] = ending.art < 8 ? V.frames[ending.art] :
      [cell % 3 * 418, Math.floor(cell / 3) * 418, 418];
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.imageSmoothingQuality = 'high';
    c.drawImage(art,x,y,size,size,310,192,460,460);
    c.restore();
    rule(269,693,90,2,red);
    rule(721,693,90,2,red);
    text('ENDING ' + pad(ending.art + 1) + ' / ' + pad(Object.keys(E.endings).length),540,703,30,red,'monospace',700);
    text(ending.title,540,805,76);
    const story = V.resultText(state);
    const sizeBody = 34;
    c.font = '500 ' + sizeBody + 'px ' + sans;
    const n = Math.ceil(c.measureText(story).width / 870);
    const lines = wrap(c, story, Math.min(870,Math.ceil(c.measureText(story).width / n)+24));
    const first = 939 - (lines.length - 1) * 28;
    lines.forEach((line,i) => text(line,540,first+56*i,sizeBody,ink,sans,500));
    rule(78,1062,924,2);
    Object.entries(E.STATS).forEach(([key,label],i) => {
      const center = 193.5 + 231*i;
      if (i > 0) rule(center-115.5,1095,2,97,'#b7aa90');
      text(label,center,1123,29,dim,sans,600);
      text(state.stats[key],center,1195,60,[ '#315571',red,'#27614f','#91511b' ][i],'Georgia, serif',700);
    });
    rule(78,1237,924,2);
    text('审稿人',78,1341,55,ink,serif,900,'left');
    c.save();
    c.translate(311,1318);
    c.rotate(-.12);
    c.lineWidth=4;
    c.strokeStyle=red;
    c.strokeRect(-53,-35,106,67);
    text('二号',0,15,43,red);
    c.restore();
    const { finalAccepts } = E.summaryOf(state);
    text('初审 ' + state.seen + ' 篇   ·   录用 ' + finalAccepts + ' 篇   ·   救回 ' + state.repaired + ' 篇',
      1002,1331,29,dim,sans,500,'right');
    return canvas.toDataURL('image/png');
  }

  async function preview(holder, state) {
    const url = await draw(state);
    if (!holder.isConnected) return;
    const title = E.endings[state.ending].title;
    const img = new Image();
    img.alt = '第 ' + state.issue + ' 期 · ' + title + ' · 结局卡';
    img.src = url;
    const link = document.createElement('a');
    link.href = url;
    link.className = 'primary';
    link.download = '审稿人二号-' + pad(state.issue) + '-' + title + '.png';
    link.textContent = '下载图片';
    const caption = document.createElement('p');
    caption.className = 'subtle';
    caption.textContent = '也可长按图片保存。卡片不包含手写批注。';
    holder.replaceChildren(img,caption,link);
  }

  root.ReviewerCard = { preview };
})(globalThis);
