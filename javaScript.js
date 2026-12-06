document.addEventListener('DOMContentLoaded', () => {
    let MQ = MathQuill.getInterface(2);

    let mathFieldSpan = document.getElementById('math-field');
    let latexSpan = document.getElementById('latex-output');
    let mathField = MQ.MathField(mathFieldSpan, {
        handlers: {
            edit: function () {
                let enteredMath = mathField.latex();
                latexSpan.textContent = enteredMath;
            }
        }
    });
    MQ.MathField(document.getElementById('math-field'), { autoCommands: 'sin' });
});
function enter() {
    const mathFieldSpan = document.getElementById('math-field');
    const enteredMath = document.getElementById('latex-output').textContent;
    const resultDisplay = document.getElementById('result');
    const exp = parse(enteredMath);
    console.log(JSON.stringify(exp, null, 2));
    let result = differentiate(exp);
    console.log(JSON.stringify(result, null, 2));
    let simplified = simplify(result);
    console.log(JSON.stringify(simplified, null, 2));
    resultDisplay.textContent = toString(simplified);
}
function split(input) {
    const regex = /\s*(\d+(?:\.\d+)?|[a-zA-Z]+|[+\-*\/^{}]|(\\frac)|(\\left\()|(\\right\))|(\\cdot))/gy;
    const exp = [];
    let position = 0;

    while (position < input.length) {
        regex.lastIndex = position;
        const match = regex.exec(input);

        if (!match) {
            throw new Error("Invalid character at position " + position);
        }

        exp.push(match[1]);
        position = regex.lastIndex;
    }

    return exp;
}
function parse(input) {
    const exp = split(input);
    exp.forEach((value, index) => { console.log(`${index}:${value}`) });
    let pos = 0;

    function peek() {
        return exp[pos];
    }

    function consume() {
        return exp[pos++];
    }

    function expression(minPrecedence = 0) {
        let left;
        const current = consume();

        if (!isNaN(current)) {
            left = { type: "num", value: Number(current) };
        }

        else if (current === "-") {
            left = {
                type: "bin",
                op: "*",
                left: { type: "num", value: -1 },
                right: expression(3)
            };
        }
        else if (/^[a-zA-Z]+$/.test(current)) {
            if (peek() === "\\left(") {
                consume();

                const arg = expression();

                if (consume() !== "\\right)") {
                    throw new Error("Missing closing parenthesis");
                }

                left = { type: "func", name: current, arg };
            } else {
                left = { type: "var", name: current };
            }
        } else if (current === "\\left(") {
            left = expression();
            if (consume() !== "\\right)") {
                throw new Error("Missing closing parenthesis");
            }
        }
        else if (current === "{") {
            left = expression();
            if (consume() !== "}") {
                throw new Error("Missing closing parenthesis");
            }
        }
        else if (current === "\\frac") {
            if (consume() !== "{") {
                throw new Error("Expected '{' after \\frac");
            }
            left = expression();
            if (consume() !== "}") {
                throw new Error("Expected '}' after numerator");
            }
            if (consume() !== "{") {
                throw new Error("Expected '{' before denominator");
            }
            let right = expression();
            if (consume() !== "}") {
                throw new Error("Expected '}' after denominator");
            }
            let op = "/";
            left = { type: "bin", op, left, right };
        }
        else {
            throw new Error("Unexpected exp: " + current);
        }
        const precedence = {
            "+": 1,
            "-": 1,
            "\\cdot": 2,
            "^": 4
        };
        while (peek() && precedence[peek()] >= minPrecedence) {
            const op = consume();
            const p = precedence[op];

            const nextMin = op === "^" ? p : p + 1;

            const right = expression(nextMin);
            if (op === "\\cdot") {
                let op = "*";
                left = {
                    type: "bin",
                    op,
                    left,
                    right
                };
            } else {
                left = {
                    type: "bin",
                    op,
                    left,
                    right
                };
            }
        }

        return left;
    }

    const result = expression();

    if (pos !== exp.length) {
        throw new Error("Unexpected exp: " + peek());
    }

    return result;
}
function getConstantValue(node) {
    if (node.type === "num") {
        return node.value;
    }

    if (node.type === "bin") {
        const left = getConstantValue(node.left);
        const right = getConstantValue(node.right);

        if (left === null || right === null) {
            return null;
        }

        switch (node.op) {
            case "+":
                return left + right;
            case "-":
                return left - right;
            case "*":
                return left * right;
            case "/":
                return right !== 0 ? left / right : null;
            case "^":
                return left ** right;
        }
    }

    return null;
}
function differentiate(node, variable = "x") {
    const zero = () => ({ type: "num", value: 0 });
    const one = () => ({ type: "num", value: 1 });

    if (node.type === "num") {
        return zero();
    }

    if (node.type === "var") {
        return node.name === variable ? one() : zero();
    }

    if (node.type === "bin") {
        const u = node.left;
        const v = node.right;

        const du = differentiate(u, variable);
        const dv = differentiate(v, variable);

        switch (node.op) {
            case "+":
                return bin("+", du, dv);

            case "-":
                return bin("-", du, dv);

            case "*":
                return bin("+",
                    bin("*", du, v),
                    bin("*", u, dv)
                );

            case "/":
                return bin("/",
                    bin("-",
                        bin("*", du, v),
                        bin("*", u, dv)
                    ),
                    bin("^", v, { type: "num", value: 2 })
                );

            case "^":
                let constantValue = getConstantValue(v);
                    if (constantValue !== null) {
                        return bin("*",
                            bin("*",
                                { type: "num", value: constantValue },
                                bin("^", u, {
                                    type: "num",
                                    value: constantValue - 1
                                })
                            ),
                            du
                        );
                    }
                return bin("*",
                    node,
                    bin("+",
                        bin("*", dv, func("ln", u)),
                        bin("/", bin("*", v, du), u)
                    )
                );
        }
    }

    if (node.type === "func") {
        const u = node.arg;
        const du = differentiate(u, variable);

        switch (node.name) {
            case "sin":
                return bin("*", func("cos", u), du);

            case "cos":
                return bin("*",
                    bin("*",
                        { type: "num", value: -1 },
                        func("sin", u)
                    ),
                    du
                );

            case "tan":
                return bin("/",
                    du,
                    bin("^", func("cos", u), {
                        type: "num", value: 2
                    })
                );

            case "ln":
                return bin("/", du, u);

            case "exp":
                return bin("*", func("exp", u), du);

            case "sqrt":
                return bin("/",
                    du,
                    bin("*",
                        { type: "num", value: 2 },
                        func("sqrt", u)
                    )
                );

            default:
                throw new Error("Unsupported function: " + node.name);
        }
    }
}

function bin(op, left, right) {
    return { type: "bin", op, left, right };
}

function func(name, arg) {
    return { type: "func", name, arg };
}

function simplify(node) {
    if (node.type === "num" || node.type === "var") {
        return node;
    }

    if (node.type === "func") {
        return {
            ...node,
            arg: simplify(node.arg)
        };
    }

    let left = simplify(node.left);
    let right = simplify(node.right);

    const isNum = n => n.type === "num";
    const value = n => n.value;

    if (isNum(left) && isNum(right)) {
        switch (node.op) {
            case "+": return { type: "num", value: value(left) + value(right) };
            case "-": return { type: "num", value: value(left) - value(right) };
            case "*": return { type: "num", value: value(left) * value(right) };
            case "/":
                if (value(right) !== 0) {
                    return { type: "num", value: value(left) / value(right) };
                }
                break;
            case "^": return { type: "num", value: value(left) ** value(right) };
        }
    }

    // Identity rules
    if (node.op === "+") {
        if (isNum(left) && value(left) === 0) return right;
        if (isNum(right) && value(right) === 0) return left;
    }

    if (node.op === "-") {
        if (isNum(right) && value(right) === 0) return left;
        if (isNum(left) && value(left) === 0) {
            return simplify(bin("*",
                { type: "num", value: -1 }, right));
        }
    }

    if (node.op === "*") {
        if ((isNum(left) && value(left) === 0) ||
            (isNum(right) && value(right) === 0)) {
            return { type: "num", value: 0 };
        }
        if (isNum(left) && value(left) === 1) return right;
        if (isNum(right) && value(right) === 1) return left;
    }

    if (node.op === "/") {
        if (isNum(left) && value(left) === 0) {
            return { type: "num", value: 0 };
        }
        if (isNum(right) && value(right) === 1) return left;
    }

    if (node.op === "^") {
        if (isNum(right) && value(right) === 0) {
            return { type: "num", value: 1 };
        }
        if (isNum(right) && value(right) === 1) return left;
    }

    return { type: "bin", op: node.op, left, right };
}

function toString(node, parentPrecedence = 0) {
    if (node.type === "num") {
        return String(Number(node.value.toFixed(10)));
    }

    if (node.type === "var") {
        return node.name;
    }

    if (node.type === "func") {
        return `${node.name}(${toString(node.arg)})`;
    }

    const precedence = {
        "+": 1,
        "-": 1,
        "*": 2,
        "/": 2,
        "^": 4
    };

    const p = precedence[node.op];

    const left = toString(node.left, p);
    const right = toString(
        node.right,
        p + (node.op === "^" ? -1 : 1)
    );

    let result = `${left} ${node.op} ${right}`;

    if (p < parentPrecedence) {
        result = `(${result})`;
    }

    return result;
}

function symbolicDifferentiate(input, variable = "x") {
    const tree = parse(input);
    const derivative = differentiate(tree, variable);
    const simplified = simplify(derivative);
    return toString(simplified);
}