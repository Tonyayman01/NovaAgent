// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20Like {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

contract NovaSwapRouter {
    struct Pool {
        uint256 reserveA;
        uint256 reserveB;
    }

    mapping(bytes32 => Pool) public pools;

    event LiquidityAdded(address indexed tokenA, address indexed tokenB, uint256 amountA, uint256 amountB);
    event Swapped(address indexed user, address indexed tokenIn, address indexed tokenOut, uint256 amountIn, uint256 amountOut);

    function addLiquidity(address tokenA, address tokenB, uint256 amountA, uint256 amountB) external {
        require(tokenA != tokenB, "SAME_TOKEN");
        require(amountA > 0 && amountB > 0, "ZERO_AMOUNT");
        (address sortedA, address sortedB, uint256 sortedAmountA, uint256 sortedAmountB) = _sort(tokenA, tokenB, amountA, amountB);
        IERC20Like(tokenA).transferFrom(msg.sender, address(this), amountA);
        IERC20Like(tokenB).transferFrom(msg.sender, address(this), amountB);
        Pool storage pool = pools[_poolId(sortedA, sortedB)];
        pool.reserveA += sortedAmountA;
        pool.reserveB += sortedAmountB;
        emit LiquidityAdded(tokenA, tokenB, amountA, amountB);
    }

    function getAmountOut(address tokenIn, address tokenOut, uint256 amountIn) public view returns (uint256) {
        require(amountIn > 0, "ZERO_AMOUNT");
        (address tokenA, address tokenB) = _sortTokens(tokenIn, tokenOut);
        Pool storage pool = pools[_poolId(tokenA, tokenB)];
        (uint256 reserveIn, uint256 reserveOut) = tokenIn == tokenA ? (pool.reserveA, pool.reserveB) : (pool.reserveB, pool.reserveA);
        require(reserveIn > 0 && reserveOut > 0, "NO_LIQUIDITY");
        uint256 amountInWithFee = amountIn * 997;
        return (amountInWithFee * reserveOut) / ((reserveIn * 1000) + amountInWithFee);
    }

    function swap(address tokenIn, address tokenOut, uint256 amountIn, uint256 minAmountOut, address recipient) external returns (uint256 amountOut) {
        require(recipient != address(0), "ZERO_RECIPIENT");
        (address tokenA, address tokenB) = _sortTokens(tokenIn, tokenOut);
        bytes32 poolId = _poolId(tokenA, tokenB);
        Pool storage pool = pools[poolId];
        amountOut = getAmountOut(tokenIn, tokenOut, amountIn);
        require(amountOut >= minAmountOut, "SLIPPAGE");
        IERC20Like(tokenIn).transferFrom(msg.sender, address(this), amountIn);
        IERC20Like(tokenOut).transfer(recipient, amountOut);
        if (tokenIn == tokenA) {
            pool.reserveA += amountIn;
            pool.reserveB -= amountOut;
        } else {
            pool.reserveB += amountIn;
            pool.reserveA -= amountOut;
        }
        emit Swapped(msg.sender, tokenIn, tokenOut, amountIn, amountOut);
    }

    function _sort(address tokenA, address tokenB, uint256 amountA, uint256 amountB) internal pure returns (address, address, uint256, uint256) {
        if (tokenA < tokenB) return (tokenA, tokenB, amountA, amountB);
        return (tokenB, tokenA, amountB, amountA);
    }

    function _sortTokens(address tokenA, address tokenB) internal pure returns (address, address) {
        require(tokenA != tokenB, "SAME_TOKEN");
        return tokenA < tokenB ? (tokenA, tokenB) : (tokenB, tokenA);
    }

    function _poolId(address tokenA, address tokenB) internal pure returns (bytes32) {
        return keccak256(abi.encode(tokenA, tokenB));
    }
}
