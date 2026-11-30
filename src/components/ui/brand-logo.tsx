import Image from "next/image";

export function BrandLogo() {
  return (
    <>
      <Image className="brand-logo brand-logo-light" src="/saberotask.png" alt="Sabero Tasks"
        width={2172} height={724} sizes="(max-width: 784px) 160px, 208px" />
      <Image className="brand-logo brand-logo-dark" src="/saberodark.png" alt="Sabero Tasks"
        width={1774} height={887} sizes="(max-width: 784px) 160px, 208px" />
    </>
  );
}
