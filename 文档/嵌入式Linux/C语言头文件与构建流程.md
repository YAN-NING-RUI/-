# Linux C 语言头文件与构建流程

头文件提供编译时使用的接口声明，函数实现则通过目标文件或库参与链接。同一份头文件可以配合静态链接或动态链接使用；`#include` 本身不能决定链接方式。

本专题面向 Ubuntu、GNU GCC、GNU Binutils 与常见 ELF/glibc Linux 环境。阅读顺序为：本文 → [静态链接与动态链接](./静态链接与动态链接.md) → [共享库路径与二进制排查](./共享库路径与二进制排查.md)。STM32 固件的段布局与复位初始化见[链接脚本与启动初始化](../固件基础/链接脚本与启动初始化.md)。

## 文件类型与职责 {#file-types}

| 文件 | 含义 | 作用 |
| --- | --- | --- |
| `.h` | 头文件 | 共享函数声明、类型、宏及适合放在头文件中的定义 |
| `.c` | C 源文件 | 保存 C 语言源代码及函数实现 |
| `.i` | 预处理结果 | 已展开头文件、宏与条件编译的 C 源代码 |
| `.s` | 汇编源文件 | 保存汇编代码 |
| `.o` | 可重定位目标文件 | 保存代码、数据、符号与重定位信息 |
| `.a` | 静态归档库 | 通常由多个 `.o` 组成，供链接器按需提取成员 |
| `.so` | 共享对象 | 作为独立文件参与动态链接 |
| ELF 可执行文件 | 程序映像 | Linux 程序通常没有固定扩展名；STM32 工程常用 `.elf` |
| `.bin` | 裸二进制镜像 | 通常不保留完整 ELF 符号等元数据，常用于固件烧录 |

文件扩展名帮助工具识别输入用途；分析已有二进制时，仍应通过 `file`、`readelf` 检查实际格式。头文件本身既不是静态库，也不是动态库。

## 从源代码到可执行文件 {#build-stages}

```text
main.c + calc.h → 预处理 main.i → 编译 main.s → 汇编 main.o
calc.c + calc.h → 预处理、编译、汇编 → calc.o
main.o + calc.o / 库 → 链接 → ELF 可执行程序
```

| 阶段 | 作用 | 分步命令 |
| --- | --- | --- |
| 预处理 | 展开包含、宏和条件编译 | `gcc -E main.c -o main.i` |
| 编译 | 将预处理后的 C 转成汇编 | `gcc -S main.i -o main.s` |
| 汇编 | 将汇编转成目标文件 | `gcc -c main.s -o main.o` |
| 链接 | 解析符号、重定位并形成输出文件 | `gcc main.o calc.o -o main` |

执行最后一行前，还需用 `gcc -c calc.c -o calc.o` 提供实现。日常使用 `gcc main.c calc.c -o main` 时，GCC 驱动程序会调用这些构建环节。`-E`、`-S`、`-c` 分别停在预处理、编译和生成目标文件之后，`-o` 指定输出文件。 [GCC · 构建阶段与输出选项](https://gcc.gnu.org/onlinedocs/gcc/Overall-Options.html)

## 三种链接方式共用的源代码 {#example-source}

在 Linux Shell 中建立实验目录：

```bash
mkdir -p ~/link_test
cd ~/link_test
```

用编辑器保存以下三个文件。后续实验均在该目录中运行，代码只在这里维护一份。

```text
link_test/
├── calc.h
├── calc.c
└── main.c
```

`calc.h` 定义接口：

```c
#ifndef CALC_H
#define CALC_H

int add(int a, int b);

#endif
```

`calc.c` 提供实现：

```c
#include "calc.h"

int add(int a, int b)
{
    return a + b;
}
```

`main.c` 调用接口：

```c
#include <stdio.h>
#include "calc.h"

int main(void)
{
    printf("add = %d\n", add(10, 20));
    return 0;
}
```

`int add(int a, int b);` 告诉编译器参数及返回值类型。对于这个普通函数声明，写成 `extern int add(int a, int b);` 也有相同效果。`#include` 让声明在当前翻译单元可见，不会自动寻找或编译 `calc.c`。 [GCC 预处理器 · 头文件](https://gcc.gnu.org/onlinedocs/cpp/Header-Files.html)

## 声明可见与实现可用的区别 {#declaration-and-definition}

下面的命令只编译调用者，可以成功得到保留了 `add` 未解析引用的 `main.o`：

```bash
gcc -c main.c -o main.o
```

若直接生成可执行文件，却没有提供函数实现：

```bash
gcc main.o -o main_missing
```

链接器通常报告 `undefined reference to 'add'`。完整写法需要加入 `calc.o`，或使用下一篇中的 `.a` / `.so`。`stdio.h` 提供 `printf` 声明；普通 GCC Linux 链接命令通常还会自动加入 C 运行库，因此无需在这个实验里显式写 `-lc`。 [GCC · 链接选项](https://gcc.gnu.org/onlinedocs/gcc/Link-Options.html)

头文件可以包含宏、类型和 `static inline` 函数定义。普通具有外部链接属性的函数定义若被放入多个 `.c` 包含的头文件，可能造成重复定义。包含保护只避免同一个翻译单元内的重复包含，不能合并不同目标文件中的函数实现。

## 从 Linux 实验联系 STM32 工程 {#firmware-connection}

```text
stm32h7xx_hal_gpio.h → 接口声明
stm32h7xx_hal_gpio.c → 函数实现
stm32h7xx_hal_gpio.o → 目标文件
firmware.elf        → 构建时链接形成的固件
firmware.bin        → 从固件映像转换得到的裸镜像
```

传统裸机工程通常把所需模块的目标代码链接进固件。若将目标文件归档成 `libhal.a`，才形成静态库。Flash/RAM 的布局、`.data` 复制和 `.bss` 清零集中记录在[链接脚本与启动初始化](../固件基础/链接脚本与启动初始化.md)，此处不重复展开。

原稿完整保存在[原始资料](https://github.com/YAN-NING-RUI/-/blob/main/原始资料/Linux的C语言头文件与链接机制.md)。本机还可通过 `man gcc` 查命令选项。

[下一篇：静态链接与动态链接](./静态链接与动态链接.md)
