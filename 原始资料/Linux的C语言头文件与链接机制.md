# C / Linux 学习笔记：头文件、静态链接与动态链接

> 适用环境：Ubuntu、GNU GCC、GNU Binutils、常见 ELF/glibc Linux 系统。裸机 MCU 和 BusyBox 系统的工具及运行环境可能不同。

## 1. 核心结论

- 头文件（`.h`）用于提供源代码层面的接口，例如函数声明、类型定义和宏定义；它不是静态库，也不是动态库。
- 静态链接（Static Linking）：在构建可执行文件时，将所需的目标代码合并到最终文件中，并完成相应的符号解析与重定位。
- 静态链接库（Static Library，`.a`）：通常是多个可重定位目标文件（`.o`）的归档，链接器按需提取成员。
- 动态链接库（Shared Library，`.so`）：独立的共享对象，常规动态链接在构建时建立依赖，运行时由动态链接器加载并完成必要的符号解析与重定位。
- 直接将多个 `.c` 文件编译成 `.o` 再链接，也属于对这些目标文件的静态链接，但不代表使用了 `.a` 静态库，也不意味着整个程序完全静态链接。

**判断依据不是是否使用 `#include`，而是函数实现如何参与链接，以及是否依赖独立的共享对象。**

## 2. 文件类型与作用

| 文件 | 含义 | 主要作用 |
|---|---|---|
| `.h` | Header | 函数声明、类型、宏、内联函数等 |
| `.c` | C Source | C 语言源代码及函数实现 |
| `.i` | Preprocessed Source | 预处理后的源代码 |
| `.s` | Assembly | 汇编代码 |
| `.o` | Object File | 可重定位目标文件，包含代码、数据、符号和重定位信息 |
| `.a` | Archive | 静态库，通常包含多个 `.o` 文件 |
| `.so` | Shared Object | 动态链接库 |
| ELF 可执行文件 | Executable | Linux 可执行程序或嵌入式 ELF 固件 |
| `.bin` | Raw Binary | 裸二进制镜像，常用于 MCU 固件烧录 |

注意：头文件并非只能写声明，也可以包含宏、`static inline` 函数等定义。普通具有外部链接属性的函数定义通常不应直接写进被多个 `.c` 文件包含的头文件，否则可能产生重复定义错误。

## 3. C 程序的构建过程

```mermaid
flowchart TD
    H[头文件 calc.h] --> P[预处理]
    C[源文件 main.c] --> P
    P --> I[main.i]
    I --> S[编译：main.s]
    S --> O[汇编：main.o]
    O --> L[链接器]
    A[外部 .o 或 .a 或 .so] --> L
    L --> E[ELF 可执行文件]
```

| 阶段 | 英文 | 作用 | GCC 示例 |
|---|---|---|---|
| 预处理 | Preprocessing | 展开头文件、宏、条件编译 | `gcc -E main.c -o main.i` |
| 编译 | Compilation | 将预处理后的 C 代码转换为汇编 | `gcc -S main.i -o main.s` |
| 汇编 | Assembly | 将汇编转换为可重定位目标文件 | `gcc -c main.s -o main.o` |
| 链接 | Linking | 合并目标代码、解析符号、建立依赖 | `gcc main.o calc.o -o main` |

`#include "calc.h"` 发生在预处理阶段；静态与动态链接的区别主要体现在链接和运行阶段。

## 4. 实验：同一套源代码，三种链接方式

### 4.1 创建工程

```bash
mkdir -p ~/Desktop/link_test
cd ~/Desktop/link_test
```

使用编辑器建立以下三个文件：

```text
link_test/
├── main.c
├── calc.h
└── calc.c
```

`calc.h`：接口声明

```c
#ifndef CALC_H
#define CALC_H

int add(int a, int b);

#endif
```

`calc.c`：函数实现

```c
#include "calc.h"

int add(int a, int b)
{
    return a + b;
}
```

`main.c`：调用函数

```c
#include <stdio.h>
#include "calc.h"

int main(void)
{
    printf("add = %d\n", add(10, 20));
    return 0;
}
```

头文件中的 `int add(int a, int b);` 告诉编译器函数的参数及返回值类型。对于这个普通的函数声明，`extern int add(int a, int b);` 也具有相同效果。

只编译不链接，可以成功生成目标文件：

```bash
gcc -c main.c -o main.o
```

但如果没有提供 `add()` 的实现就尝试生成可执行文件：

```bash
gcc main.c -o main
```

通常会得到 `undefined reference to 'add'` 链接错误。头文件不会自动寻找或编译对应的 `.c` 文件。

### 4.2 方式一：直接链接目标文件

```bash
gcc -c main.c -o main.o
gcc -c calc.c -o calc.o
gcc main.o calc.o -o main_direct
./main_direct
```

也可以一步执行：

```bash
gcc main.c calc.c -o main_direct
```

```text
main.c + calc.h ──编译──> main.o ──┐
                                  ├──链接──> main_direct
calc.c + calc.h ──编译──> calc.o ──┘          内含 add() 实现
```

`add()` 的机器代码进入 `main_direct`；运行时不再需要 `calc.c`、`calc.h` 或 `calc.o`。但程序仍可能动态依赖 libc 等其他库。

### 4.3 方式二：静态链接库（.a）

```bash
gcc -c calc.c -o calc.o
ar rcs libcalc.a calc.o
gcc main.c ./libcalc.a -o main_static
./main_static
```

`ar rcs` 的含义：

- `r`：插入或替换归档成员。
- `c`：创建归档时不发出创建提示。
- `s`：生成或更新符号索引。

```text
calc.c ──编译──> calc.o ──ar──> libcalc.a
                                    │ 提取需要的目标文件
main.c + calc.h ──编译──> main.o ────┴──链接──> main_static
                                               内含 add() 实现
```

运行时不需要 `libcalc.a` 文件。静态库更新后，通常需要重新链接主程序才能使用新实现；不一定需要重新编译没有变化的源文件。

如果希望整个程序尽可能完全静态链接，可以使用 `gcc -static`，但前提是所需的静态依赖库均已安装，且运行环境满足相关限制。此处 `main_static` 仅表示 `calc` 是静态链接的，并非保证 libc 也是静态链接的。

### 4.4 方式三：动态链接库（.so）

```bash
gcc -fPIC -shared calc.c -o libcalc.so
gcc main.c -L. -lcalc -Wl,-rpath,'$ORIGIN' -o main_dynamic
./main_dynamic
```

也可以分两步生成共享库：

```bash
gcc -fPIC -c calc.c -o calc_pic.o
gcc -shared calc_pic.o -o libcalc.so
```

```text
calc.c ──PIC 编译──> calc_pic.o ──共享库链接──> libcalc.so
                                                  │
main.c + calc.h ──编译──> main.o ──链接──> main_dynamic
                                                  │
                           运行时加载共享对象并解析符号
                                                  ▼
                                               add()
```

三个可执行程序的预期输出一致：

```text
add = 30
```

区别在于 `main_dynamic` 中通常只有对 `add()` 的动态符号引用及调用所需的信息，函数机器代码仍存放在 `libcalc.so` 中。

## 5. 动态库相关的 GCC 参数

| 参数 | 作用 |
|---|---|
| `-c` | 生成目标文件，不执行最终链接 |
| `-o` | 指定输出文件名 |
| `-I目录` | 添加头文件搜索路径（大写 I） |
| `-L目录` | 添加构建时库文件搜索路径（大写 L） |
| `-lcalc` | 搜索并链接名为 calc 的库（小写 l） |
| `-fPIC` | 生成位置无关代码（Position Independent Code） |
| `-shared` | 生成共享对象 |
| `-Wl,选项` | 将选项传递给链接器 |
| `-static` | 尝试使用静态库进行链接，避免普通共享库依赖 |

`-lcalc` 根据常见 GNU 链接规则搜索 `libcalc.so` 或 `libcalc.a`，通常在同一搜索目录中优先选择 `.so`。若要明确选用静态库，可以直接写 `./libcalc.a`。库参数通常放在引用该库的目标文件之后，以避免静态归档扫描顺序导致的未定义引用问题。

## 6. 构建时搜索路径与运行时搜索路径

这两个阶段不能混淆：

- `-I`：编译时寻找头文件。
- `-L`：链接时寻找库文件。
- `LD_LIBRARY_PATH`、ELF 的 `RUNPATH/RPATH`、系统库缓存和默认路径：运行时寻找共享库。

如果不设置运行时路径：

```bash
gcc main.c -L. -lcalc -o main_dynamic
./main_dynamic
```

可能报错：

```text
error while loading shared libraries: libcalc.so:
cannot open shared object file: No such file or directory
```

临时解决办法（仅对本次命令生效）：

```bash
LD_LIBRARY_PATH=. ./main_dynamic
```

推荐用于本实验的构建方式：

```bash
gcc main.c -L. -lcalc -Wl,-rpath,'$ORIGIN' -o main_dynamic
```

`$ORIGIN` 由动态链接器解释，表示包含该引用的 ELF 对象所在目录；在此处即主程序所在目录。单引号用于阻止 Shell 提前展开变量。现代 GNU 链接器通常生成 `DT_RUNPATH`，具体可用 `readelf -d` 检查。

不要把 `LD_LIBRARY_PATH=.` 当作生产环境的默认设置，以免从不可信的当前工作目录加载库。系统级部署可通过合适的安装路径、SONAME 和动态库配置管理依赖。

## 7. 静态链接与动态链接对比

| 对比项 | 静态链接 `.o` / `.a` | 动态链接 `.so` |
|---|---|---|
| 头文件 | 通常需要接口声明 | 通常需要接口声明 |
| 实现位置 | 链入最终可执行文件 | 保存在独立共享对象中 |
| 运行时是否需要该库文件 | 不需要 | 需要对应共享对象可用 |
| 库更新 | 通常需重新链接应用 | ABI 兼容时通常可以替换库并重启应用 |
| 可执行文件体积 | 通常较大 | 通常较小（不含外部库体积） |
| 内存占用 | 不同程序通常各自包含库代码 | 多个进程可共享同一库的只读代码页 |
| 部署 | 对该库而言依赖较少 | 需要管理库版本和搜索路径 |
| 启动与调用 | 通常少一些动态解析开销 | 可能有加载、重定位和间接调用开销 |
| 常见场景 | 裸机 MCU、独立工具、固定固件 | Linux 应用、系统库、SDK、插件 |

说明：动态库不保证总磁盘或内存占用一定更小；不同进程的可写全局数据通常独立。动态库也不一定明显更慢，性能需要结合实现和实际测试判断。静态库与动态库都可以在不提供源代码的情况下交付，但都不能保证防止逆向分析。

## 8. 如何检查二进制文件

| 命令 | 作用 |
|---|---|
| `file` | 查看文件类型、目标 CPU 架构等 |
| `nm` | 查看符号表 |
| `nm -D` | 查看动态符号表 |
| `readelf -h` | 查看 ELF 文件头 |
| `readelf -d` | 查看动态段与库依赖 |
| `ldd` | 查看可信程序的运行时动态库依赖 |
| `objdump -d` | 反汇编 |
| `ar t` | 列出静态库成员 |
| `ldconfig -p` | 查看系统动态库缓存（glibc 环境） |

实验命令：

```bash
ar t libcalc.a
nm main_direct | grep ' add$'
nm main_static | grep ' add$'
nm -D main_dynamic | grep ' add$'
nm -D --defined-only libcalc.so | grep ' add$'
readelf -d main_dynamic
ldd ./main_dynamic
file libcalc.so
```

典型符号输出（地址会随编译环境变化）：

```text
main_direct:   000000000000xxxx T add
main_static:   000000000000xxxx T add
main_dynamic:                  U add
libcalc.so:    000000000000xxxx T add
```

- `T`：符号定义在代码段中，通常具有全局绑定。
- `U`：当前文件未定义该符号，需要由其他对象提供定义。
- `DT_NEEDED`：记录 ELF 运行时依赖的共享库名称。

对于来源不明的程序，不建议直接使用 `ldd`；优先使用 `readelf -d` 静态查看其直接依赖。

## 9. 与 STM32 裸机及嵌入式 Linux 的关系

### STM32 裸机开发

以 HAL GPIO 为例：

```text
stm32f4xx_hal_gpio.h  → 接口声明
stm32f4xx_hal_gpio.c  → 函数实现
stm32f4xx_hal_gpio.o  → 编译后的目标文件
firmware.elf          → 静态链接后的固件
firmware.bin          → 转换后的裸二进制镜像
```

传统裸机 MCU 工程通常在构建时将所需的模块链接进固件。如果将多个 HAL 目标文件打包为 `libhal.a`，则构成静态链接库。头文件本身不是库。

### 嵌入式 Linux / DSP SDK

例如封装一套 FFT、FIR、IIR 算法：

```text
DSP_SDK/
├── include/
│   └── dsp.h
└── lib/
    └── libdsp.so
```

应用通过 `dsp.h` 获得接口，通过 `libdsp.so` 使用编译后的算法实现，也可以提供 `libdsp.a` 作为静态库版本。

针对 AArch64 Linux 交叉编译示例：

```bash
aarch64-linux-gnu-gcc -fPIC -shared calc.c -o libcalc.so
file libcalc.so
```

需要安装匹配的交叉编译工具链。Ubuntu x86-64 下生成的 `.so` 不能直接用于 AArch64 开发板；除 CPU 架构外，还要检查 ABI、C 库、依赖版本及目标 sysroot 的兼容性。

## 10. 进一步学习的概念

| 概念 | 含义 |
|---|---|
| API | 源代码层面的接口约定 |
| ABI | 二进制层面的接口约定，例如调用约定、数据布局、符号等 |
| PIC | 位置无关代码，使代码适应不同加载地址 |
| Relocation | 重定位，修正代码和数据中的地址或引用 |
| GOT / PLT | ELF 动态链接常用的地址表和过程链接表，具体实现依赖架构与编译选项 |
| SONAME | 共享库的逻辑依赖名称，用于版本管理 |
| `dlopen` / `dlsym` / `dlclose` | 显式加载共享对象、查找符号、关闭句柄 |

普通动态链接的共享对象一般在程序启动时被映射，函数符号可能采用延迟绑定；而 `dlopen()` 可以在程序运行过程中按需加载库，两种方式不要混为一谈。

## 11. 最终记忆框架

```text
.h  → 告诉编译器如何使用函数（接口）
.c  → 函数源代码（实现）
.o  → 编译后的目标代码
.a  → 目标文件归档，构建时按需提取并链接
.so → 独立共享对象，运行时参与动态链接
```

**头文件解决接口可见性问题，链接解决函数实现与调用者之间的关联问题。静态链接和动态链接都可以使用同一份头文件。**

## 12. 本机参考手册

```bash
man gcc
man ar
man nm
man readelf
man ld
man ld.so
man dlopen
```

GNU 工具链与不同 Linux 发行版的具体行为可能存在差异，应以目标平台的手册和实验结果为准。
