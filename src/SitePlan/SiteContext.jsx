import styles from './SitePlan.module.css';

// Drawn in the north-up coordinate space of Whole site 2025.pdf.
// Pond outlines and proposed phase blocks follow the supplied planning drawings.
const futureLabels = [
  [430, 87, -3],
  [535, 331, -15],
  [812, 111, -3],
  [193, 684, -89],
];

export default function SiteContext() {
  return (
    <g aria-hidden="true" className={styles.siteContext}>
      <path className={styles.lake} d="M102,942 L163,864 Q215,880 286,852 C307,854 312,778 334,708 C379,611 440,521 512,480 L549,472 573,474 591,468 619,474 654,483 696,472 713,478 Q834,525 1019,642 L1070,678 V942Z" />
      <path className={styles.surveyLine} d="M69 58 121 56 151 466 169 865 M142 24 1040 0 M142 41 1040 16 M142 54 1040 29 M148 67 994 39 1021 882 M116 899 1033 874" />
      <g className={styles.proposed}>
        <path d="M270 79 987 40 986 74 269 113Z M298 119 333 117 324 146 309 172 305 194 272 196 277 174Z M349 118 423 115 Q383 154 371 198 Q363 247 400 270 L462 299 446 335 Q394 319 369 290 Q337 256 332 221 L328 192 Q329 146 349 118Z M330 381 445 356 458 387 343 412Z M442 338 469 331 486 387 459 389Z" />
        <path d="M510 112 548 110 Q582 164 583 232 L589 261 Q622 248 667 274 L655 302 Q619 274 574 291 L480 319 468 289 550 265 Q559 190 510 112Z M475 334 581 303 Q629 290 651 320 Q669 353 651 415 L620 409 Q631 373 617 348 Q606 323 578 336 L482 360Z M649 316 680 300 707 329 679 381 655 375Z" />
        <path d="M594 103 977 86 976 121 662 132 Q648 157 667 177 L711 211 Q738 170 785 151 Q817 138 844 136 L973 132 978 209 839 213 Q798 220 755 252 L720 275 699 251 Q666 220 630 207 Q602 185 603 153Z M723 281 757 252 Q792 278 823 306 Q856 329 891 325 Q949 325 972 355 L984 433 938 435 Q937 406 909 403 Q870 409 826 380 Q793 363 764 325Z M725 391 Q809 421 879 477 L878 510 Q809 454 714 420Z" />
        <path d="M171 510 Q188 503 211 498 L222 740 205 854 168 853Z M243 637 Q293 534 383 481 L411 505 Q330 570 288 663 L237 851 209 850 Q214 728 243 637Z M282 619 Q335 518 426 462 L467 450 485 477 Q395 531 313 654Z" />
      </g>
      <path className={styles.pond} d="M448 132 Q480 131 507 160 Q533 186 533 220 Q529 247 498 254 Q462 252 431 231 Q406 208 411 181 Q418 151 448 132Z M351 270 Q362 259 372 275 L403 305 Q416 324 393 337 L356 351 Q339 355 338 332 L337 293 Q339 279 351 270Z M853 229 Q877 217 899 229 Q925 245 922 271 L919 308 Q906 323 878 315 Q848 305 836 286 Q828 272 835 255 Q842 238 853 229Z" />
      <path className={styles.road} d="M157 476 C251 482 285 441 370 425 C501 392 570 394 655 423 C769 456 884 511 1012 611 M268 115 970 78 Q994 76 987 42 M418 320 Q516 298 583 281 Q641 264 696 263 Q750 245 786 203 Q838 177 909 177 Q981 174 986 147 M575 110 Q576 192 602 230 Q621 256 669 278 Q716 290 748 332 Q815 395 875 374 Q924 363 944 411 M343 118 Q327 149 321 182 Q313 226 347 268 Q366 291 421 317 Q436 340 448 391" />
      <text className={styles.lakeLabel} x="656" y="713" textAnchor="middle">Isle Lake</text>
      <path className={styles.north} d="M1019 53 1011 73 1019 69 1027 73Z" />
      <text className={styles.north} x="1019" y="87" textAnchor="middle">N</text>
      <g className={styles.phaseMarker} transform="translate(140 285)">
        <circle r="16" />
        <text textAnchor="middle" dominantBaseline="central">1A</text>
      </g>
      {futureLabels.map(([x, y, rotation]) => (
        <text
          key={x}
          className={styles.futureLabel}
          transform={`translate(${x} ${y}) rotate(${rotation})`}
          textAnchor="middle"
          dominantBaseline="central"
        >Future Development</text>
      ))}
    </g>
  );
}
