export type ProduceVisualKey =
  | "wild-forest-honey"
  | "forest-tamarind"
  | "sun-dried-mahua"
  | "sal-seeds"
  | "harida-bahada";

interface ProducePlateProps {
  produceId: ProduceVisualKey;
  title: string;
  className?: string;
}

/**
 * Distinct botanical & product plate illustrations for SAMAGNA forest produce.
 * Prevents repeating a single generic photograph across unrelated products.
 */
export function ProducePlate({
  produceId,
  title,
  className = "h-full w-full",
}: ProducePlateProps) {
  switch (produceId) {
    case "wild-forest-honey":
      return (
        <svg
          viewBox="0 0 400 250"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label={title}
          className={className}
        >
          <rect width="400" height="250" fill="#F6F3EA" />
          <rect x="20" y="20" width="360" height="210" rx="6" fill="#FFFFFF" stroke="#D8D0C0" strokeWidth="1.5" />
          {/* Honey jar */}
          <rect x="145" y="72" width="110" height="122" rx="12" fill="#E5A93C" fillOpacity="0.22" stroke="#102D20" strokeWidth="2" />
          <rect x="155" y="96" width="90" height="86" rx="6" fill="#D48C28" fillOpacity="0.45" />
          {/* Jar lid */}
          <rect x="158" y="54" width="84" height="20" rx="4" fill="#B57C4B" stroke="#102D20" strokeWidth="2" />
          {/* Label */}
          <rect x="165" y="114" width="70" height="44" rx="3" fill="#F6F3EA" stroke="#102D20" strokeWidth="1.5" />
          <path d="M180 130H220M186 142H214" stroke="#204B36" strokeWidth="2" strokeLinecap="round" />
          {/* Honeycomb & botanical leaf accent */}
          <path d="M96 140C84 126 84 106 98 96C110 106 112 126 96 140Z" fill="#71947B" stroke="#102D20" strokeWidth="1.75" />
          <path d="M302 108L314 101L326 108V122L314 129L302 122V108Z" fill="#E7E0D2" stroke="#B57C4B" strokeWidth="1.75" />
          <path d="M314 129L326 122L338 129V143L326 150L314 143V129Z" fill="#FBF3E4" stroke="#B57C4B" strokeWidth="1.75" />
          <text x="40" y="208" fill="#53655A" fontSize="12" fontFamily="monospace">
            RAW FOREST HONEY • KANDHAMAL
          </text>
        </svg>
      );

    case "forest-tamarind":
      return (
        <svg
          viewBox="0 0 400 250"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label={title}
          className={className}
        >
          <rect width="400" height="250" fill="#F6F3EA" />
          <rect x="20" y="20" width="360" height="210" rx="6" fill="#FFFFFF" stroke="#D8D0C0" strokeWidth="1.5" />
          {/* Woven tray */}
          <ellipse cx="200" cy="162" rx="112" ry="30" fill="#E7E0D2" stroke="#102D20" strokeWidth="1.75" />
          {/* Curved tamarind pods */}
          <path
            d="M122 142C132 112 162 100 186 112C196 117 194 132 180 134C162 137 150 148 142 162C132 164 118 156 122 142Z"
            fill="#B57C4B"
            stroke="#102D20"
            strokeWidth="2"
          />
          <path
            d="M192 148C208 118 242 112 268 128C276 134 270 148 256 148C238 148 224 156 214 166C202 168 188 158 192 148Z"
            fill="#8E5B32"
            stroke="#102D20"
            strokeWidth="2"
          />
          {/* Tamarind leaves */}
          <path d="M236 86C252 74 274 78 282 94C264 102 246 98 236 86Z" fill="#71947B" stroke="#102D20" strokeWidth="1.75" />
          <path d="M214 96C228 84 248 86 254 100C238 108 222 106 214 96Z" fill="#204B36" stroke="#102D20" strokeWidth="1.75" />
          <text x="40" y="208" fill="#53655A" fontSize="12" fontFamily="monospace">
            DESEEDED TAMARIND • RAYAGADA
          </text>
        </svg>
      );

    case "sun-dried-mahua":
      return (
        <svg
          viewBox="0 0 400 250"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label={title}
          className={className}
        >
          <rect width="400" height="250" fill="#F6F3EA" />
          <rect x="20" y="20" width="360" height="210" rx="6" fill="#FFFFFF" stroke="#D8D0C0" strokeWidth="1.5" />
          {/* Drying mat */}
          <rect x="86" y="132" width="228" height="46" rx="4" fill="#E7E0D2" stroke="#102D20" strokeWidth="1.75" />
          {/* Mahua blossoms */}
          <g stroke="#102D20" strokeWidth="1.75">
            <circle cx="145" cy="126" r="14" fill="#FBF3E4" />
            <circle cx="182" cy="116" r="16" fill="#E7C999" />
            <circle cx="222" cy="124" r="15" fill="#FBF3E4" />
            <circle cx="256" cy="128" r="13" fill="#E7C999" />
            <circle cx="202" cy="138" r="14" fill="#D9A86C" />
          </g>
          {/* Sun rays */}
          <circle cx="316" cy="68" r="16" fill="#FBF3E4" stroke="#B57C4B" strokeWidth="1.75" />
          <path d="M292 68H282M316 44V34M334 50L341 43M298 50L291 43" stroke="#B57C4B" strokeWidth="1.75" strokeLinecap="round" />
          <text x="40" y="208" fill="#53655A" fontSize="12" fontFamily="monospace">
            SUN-DRIED MAHUA • KEONJHAR
          </text>
        </svg>
      );

    case "sal-seeds":
    default:
      return (
        <svg
          viewBox="0 0 400 250"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label={title}
          className={className}
        >
          <rect width="400" height="250" fill="#F6F3EA" />
          <rect x="20" y="20" width="360" height="210" rx="6" fill="#FFFFFF" stroke="#D8D0C0" strokeWidth="1.5" />
          {/* Woven sack */}
          <path d="M140 94H260L272 178H128L140 94Z" fill="#E7E0D2" stroke="#102D20" strokeWidth="2" strokeLinejoin="round" />
          <path d="M150 94C154 78 246 78 250 94" stroke="#102D20" strokeWidth="2" />
          {/* Winged Sal seeds */}
          <g stroke="#102D20" strokeWidth="1.75">
            <ellipse cx="182" cy="136" rx="10" ry="15" fill="#B57C4B" />
            <path d="M182 121C174 102 166 94 156 96C164 108 174 116 182 121Z" fill="#71947B" />
            <path d="M182 121C190 102 198 94 208 96C200 108 190 116 182 121Z" fill="#71947B" />
            <ellipse cx="222" cy="144" rx="10" ry="14" fill="#8E5B32" />
          </g>
          <text x="40" y="208" fill="#53655A" fontSize="12" fontFamily="monospace">
            CLEANED SAL SEEDS • MAYURBHANJ
          </text>
        </svg>
      );
  }
}
