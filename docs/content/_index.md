+++
title = "Style HTML. Not classes."
description = "Link one stylesheet to give ordinary HTML readable type, styled native controls and print defaults."
template = "section.html"
page_template = "page.html"
sort_by = "weight"

[extra]
review_anchor = "introduction"
+++

<span id="native-css-for-semantic-html"></span>

[**Get started**](@/getting-started.md) · [Explore examples](@/examples/_index.md)

<section id="html-in-use" aria-labelledby="html-example-heading">
  <h2 id="html-example-heading">HTML in use</h2>
  <figure>
    <figcaption>HTML source</figcaption>
    <pre><code>&lt;label for=&quot;trail-check&quot;&gt;Trail sections checked&lt;/label&gt;
&lt;progress id=&quot;trail-check&quot; max=&quot;3&quot; value=&quot;2&quot;&gt;2 of 3&lt;/progress&gt;
&lt;details&gt;
  &lt;summary&gt;Conditions at the footbridge&lt;/summary&gt;
  &lt;p&gt;The upper gravel path is dry.&lt;/p&gt;
&lt;/details&gt;</code></pre>
  </figure>
  <section aria-labelledby="trail-showcase">
    <h3 id="trail-showcase">Rendered result</h3>
    <label for="trail-check">Trail sections checked</label>
    <progress id="trail-check" max="3" value="2">2 of 3</progress>
    <details>
      <summary>Conditions at the footbridge</summary>
      <p>The upper gravel path is dry.</p>
    </details>
  </section>
</section>

<span id="build-on-the-document"></span>
<span id="guides"></span>

## Find your next step

[Read the guides](@/guides/_index.md) to build and test a document, or
[try the Theme Explorer](@/examples/theme-explorer.md) to customize its colors.
