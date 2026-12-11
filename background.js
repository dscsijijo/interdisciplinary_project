let MQ;
let problemSpan;
//display the rules for differentiation
document.addEventListener('DOMContentLoaded',()=>{
    MQ=MathQuill.getInterface(2);
    MQ.StaticMath(document.getElementById("constant_rule")).latex('(c)\'=0');
    MQ.StaticMath(document.getElementById("sum_difference_rule")).latex('(f(x)\\pm g(x))\'=f\'(x)\\pm g\'(x)');
    MQ.StaticMath(document.getElementById("power_rule")).latex('(x^n)\'=nx^{n-1}');
    MQ.StaticMath(document.getElementById("product_rule")).latex('(f(x)g(x))\'=f\'(x)g(x)+f(x)g\'(x)');
    MQ.StaticMath(document.getElementById("quotient_rule")).latex('\\left(\\frac{f(x)}{g(x)}\\right)\'=\\frac{f\'(x)g(x)-f(x)g\'(x)}{(g(x))^2}');
    MQ.StaticMath(document.getElementById("chain_rule")).latex('(f(g(x)))\'=f\'(g(x))g\'(x)');
    MQ.StaticMath(document.getElementById("exponential_rule")).latex('(a^{x})\'=a^{x}\\ln(a)');
    MQ.StaticMath(document.getElementById("logarithmic_rule")).latex('(\\log_a(x))\'=\\frac{1}{x\\ln(a)}');
    MQ.StaticMath(document.getElementById("trigonometric_rule")).latex('(\\sin(x))\'=\\cos(x)');
});