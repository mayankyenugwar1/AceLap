export const cameraKeys=['V','B','X']
const icons={
 car:'M3 10l2-5h14l2 5v9h-3v-2H6v2H3z M3 10h18 M6 13h2m8 0h2 M10 15h4',
 gear:'M10 2h4l.6 3 2 .8 2.6-1.5 2.4 3.5-2 2.1.4 2.2 2.5 1.5-1.4 4-3.1-.3-1.6 1.3-.2 3H8l-.3-3-1.6-1.3-3.1.3-1.4-4 2.5-1.5.4-2.2-2-2.1 2.4-3.5 2.6 1.5 2-.8z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v5 M12 7.5v.5',
 pad:'M6 5h12q3 0 4 6l1 6q-1 5-5 0l-2-2H8l-2 2q-4 5-5 0l1-6q1-6 4-6Z M5 10h5 M7.5 7.5v5 M15 11h.4 M18 9h.4'
}
function heading(icon:keyof typeof icons,title:string){
 return '<h3><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[icon]+'"/></svg>'+title+'</h3>'
}
const cap=(key:string)=>'<kbd>'+key+'</kbd>'
export function guide(o:Record<string,number>){
 const drive=[...(o.Drive?'IJKL':'WASD')].map(cap).join('')
 const arrows=['&uarr;','&darr;','&larr;','&rarr;'].map(cap).join('')
 return `<article class="guide" aria-label="Controls">
 <div class="guide-title">Controls</div>
 <div class="guide-label">How to play &amp; input guide</div>
 <div class="group">${heading('car','Driving')}
 <div class="line">${drive} or ${arrows} &mdash; Drive / Steer</div>
 <div class="line">${cap(o.Drift?'Q':'Space')} &mdash; Drift &amp; Recharge <em></em> ${cap(o.Boost?'E':'Shift')} &mdash; Nitro Boost</div></div>
 <div class="group">${heading('car','Vehicle &amp; Camera')}
 <div class="line">${cap(cameraKeys[o.Camera])} &mdash; Cycle Camera Views</div>
 <div class="line">${cap('H')} &mdash; Headlights (Auto / Low / High)</div>
 <div class="line">${cap('R')} &mdash; Recover Vehicle <em></em> ${cap('P')} &mdash; Photo Mode</div></div>
 <div class="group">${heading('gear','System &amp; HUD')}
 <div class="line">${cap('M')} &mdash; Toggle Map <em></em> ${cap('Shift')}+${cap('M')} &mdash; Toggle Sound</div>
 <div class="line">${cap('F3')} &mdash; Telemetry <em></em> ${cap('Esc')} &mdash; Pause Game</div></div>
 <div class="group tips">${heading('info','How to Play')}
 <ul><li>Follow the glowing cyan gates along the track.</li><li>Ease off before bends, then steer &amp; drift into the turn.</li><li>Cross all 8 gates in order to complete a lap.</li></ul></div>
 <div class="group pad">${heading('pad','Gamepad')}
 <ul><li><b>Left Stick:</b> Steer <i></i> <b>Triggers:</b> Throttle &amp; Brake</li>
 <li><b>[A]</b> Drift <i></i> <b>[B]</b> Boost <i></i> <b>[Y]</b> Camera</li></ul></div>
 </article>`
}

// Fontsource 6.0.1, Latin subsets of Barlow and Barlow Semi Condensed.
export const fontLicense=`Copyright 2017 The Barlow Project Authors (https://github.com/jpt/barlow)

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded, 
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
`
