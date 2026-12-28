These two files mirror the private SESL alpha's `packages/oneui/src/controls/MediaControls.tsx` and `media.css`. Keep them identical to the library until the website consumes the package directly. The website provides its own theme tokens and examples in the playground.

To refresh from a local library checkout, run from the website root with SESL_ROOT set to that checkout.

```sh
cp "${SESL_ROOT:?}/packages/oneui/src/controls/"{MediaControls.tsx,media.css} app/components/ui/oneui/
```
