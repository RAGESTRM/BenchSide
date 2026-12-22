    // ---------- shared number pad ----------
    v.padOpen = !!s.pad; v.padSign = !!s.padSign; v.toggleSign = v.toggleSign || (() => {});
    if (s.pad) {
      v.padTitle = s.padTitle; v.expOn = s.expOn; v.expBg = s.expOn ? '#FBF3E3' : '#FFFFFF';
      v.padShow = (s.padTxt || '0') + (s.expOn || s.expTxt ? ' ×10' + sup(s.expTxt || '') : '');
      v.padSelBg = s.padFresh ? '#FBF3E3' : 'transparent';
      v.toggleExp = () => { hap(6); this.setState({ expOn: !s.expOn }); };
      v.toggleSign = () => { hap(6); const t = s.padTxt || ''; this.setState({ padTxt: t.startsWith('-') ? t.slice(1) : '-' + t, padFresh: false }); };
      const press = k => () => { hap(5); const f = s.expOn ? 'expTxt' : 'padTxt';
        const fresh = f === 'padTxt' && s.padFresh, cur = fresh && k !== '⌫' ? '' : s[f];
        let nv = cur; if (k === '⌫') nv = cur.slice(0, -1); else if (k === '.') nv = s.expOn ? cur : (cur.includes('.') ? cur : (cur || '0') + '.'); else if (k === '±') nv = s.expOn ? (cur.startsWith('-') ? cur.slice(1) : '-' + cur) : cur; else nv = (cur === '0' ? '' : cur) + k;
        if (nv.length > (s.expOn ? (nv[0] === '-' ? 3 : 2) : 12)) return; this.setState({ [f]: nv, padFresh: false }); };
      v.keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', s.expOn ? '±' : '.', '0', '⌫'].map(k => ({ label: k, aria: k === '⌫' ? 'Delete' : k === '.' ? 'Decimal point' : k === '±' ? 'Negative exponent' : k, press: press(k) }));
      v.padDone = () => { hap(8); let val = s.padTxt === '' ? null : parseFloat(s.padTxt);
        if (val != null && s.expTxt && s.expTxt !== '-') val = val * Math.pow(10, parseInt(s.expTxt, 10));
        if (val != null) val = +val.toPrecision(12);
        this.padWrite(s.pad, val); };
    }
