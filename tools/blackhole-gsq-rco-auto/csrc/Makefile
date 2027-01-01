# SPDX-License-Identifier: Apache-2.0
# Cross-architecture (x86_64 AVX-512 & ARM64) OpenMP shared library build
# for the Tenstorrent Blackhole Bit-Exact GSQ Quantizer (libbh_gsq_quant.so).
CXX ?= g++
ARCH_FLAGS ?= -march=native
CXXFLAGS := -O3 -std=gnu++20 $(ARCH_FLAGS) -ffp-contract=off -fPIC -fopenmp \
            -I. -Wall -Wextra -Wpedantic -Wshadow -Werror -Wno-unused-parameter

TARGET := libbh_gsq_quant.so
SRCS := bh_gsq_quant.cpp bh_gsq_c_api.cpp
HDRS := bh_gsq_abi.h bh_gsq_quant.h

.PHONY: all clean

all: $(TARGET)

$(TARGET): $(SRCS) $(HDRS)
	$(CXX) $(CXXFLAGS) -shared -o $@ $(SRCS) -lm

clean:
	rm -f $(TARGET) *.o
